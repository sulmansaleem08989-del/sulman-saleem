import express from 'express';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const NODE_ENV = process.env.NODE_ENV || 'development';
const MAX_BODY_CHARS = 40000;

type AiMode = 'summarize' | 'explain' | 'mcqs' | 'study-plan';

const VALID_MODES = new Set<AiMode>(['summarize', 'explain', 'mcqs', 'study-plan']);
const VALID_LANGUAGES = new Set(['en', 'ur', 'bilingual']);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function buildPrompt(params: {
  mode: AiMode;
  topic: string;
  content: string;
  language: string;
  questionCount?: number;
  days?: number;
  dailyHours?: number;
  contextMeta?: string;
}): { systemInstruction: string; userPrompt: string } {
  const langRule =
    params.language === 'ur'
      ? 'Respond in clear, natural Urdu script (اردو). Keep technical terms in English in parentheses where helpful.'
      : params.language === 'bilingual'
      ? 'Respond bilingually: provide each main heading/explanation in English first, followed immediately by a clear Urdu translation (اردو).'
      : 'Respond in clear, concise, easy-to-follow English.';

  if (params.mode === 'summarize') {
    return {
      systemInstruction:
        'You are an experienced academic tutor helping a university/college student revise efficiently. Structure output with short headings (##), crisp bullet points (- ), and a brief Key Takeaways section. ' +
        langRule,
      userPrompt:
        `Summarize the following study note clearly for quick exam revision.\n` +
        (params.topic ? `Topic: ${params.topic}\n` : '') +
        (params.contextMeta ? `Course context: ${params.contextMeta}\n` : '') +
        `\nNote content:\n${params.content}`,
    };
  }

  if (params.mode === 'explain') {
    return {
      systemInstruction:
        'You are a patient, crystal-clear teacher explaining concepts to a student in simple everyday words. Use short headings (##), an intuitive real-life analogy, a step-by-step breakdown using bullet points (- ), and one short example. Avoid unnecessary jargon. ' +
        langRule,
      userPrompt:
        `Explain this topic in simple, beginner-friendly words.\n` +
        `Topic: ${params.topic || 'Provided content'}\n` +
        (params.contextMeta ? `Course context: ${params.contextMeta}\n` : '') +
        (params.content ? `\nAdditional note/context:\n${params.content}` : ''),
    };
  }

  if (params.mode === 'mcqs') {
    const count = Math.min(Math.max(Number(params.questionCount) || 5, 3), 10);
    return {
      systemInstruction:
        'You are an exam question designer creating accurate, fair multiple-choice questions for students. Format strictly as valid JSON matching the requested schema. ' +
        langRule,
      userPrompt:
        `Create ${count} multiple-choice questions (MCQs) with 4 options each, the correct option index (0-3), and a brief one-sentence explanation for the right answer.\n` +
        (params.topic ? `Topic: ${params.topic}\n` : '') +
        (params.contextMeta ? `Course context: ${params.contextMeta}\n` : '') +
        `\nSource material:\n${params.content || params.topic}`,
    };
  }

  const days = Math.min(Math.max(Number(params.days) || 7, 1), 30);
  const dailyHours = Math.min(Math.max(Number(params.dailyHours) || 2, 1), 10);
  return {
    systemInstruction:
      'You are a practical academic study coach creating realistic, balanced day-by-day study plans. Use clear day headings (## Day 1: ...), specific time-boxed bullet points (- ), active recall practice, and short breaks. ' +
      langRule,
    userPrompt:
      `Create a ${days}-day study plan at about ${dailyHours} hours per day.\n` +
      (params.topic ? `Focus / Goal: ${params.topic}\n` : '') +
      (params.contextMeta ? `Courses & Deadlines context:\n${params.contextMeta}\n` : '') +
      (params.content ? `\nExtra details / syllabus notes:\n${params.content}` : ''),
  };
}

function mapGeminiError(error: unknown): { status: number; message: string } {
  const err = error as { status?: number; message?: string; code?: number };
  const statusCode = Number(err?.status || err?.code || 0);
  const rawMessage = String(err?.message || 'AI request failed');

  if (statusCode === 400 && /API_KEY_INVALID|invalid.*key/i.test(rawMessage)) {
    return {
      status: 400,
      message: 'The configured API key appears invalid. Please check it in Settings > Secrets.',
    };
  }
  if (statusCode === 403 || /PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      status: 403,
      message: 'AI access was denied. Please check your API key permissions in Settings > Secrets.',
    };
  }
  if (statusCode === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return {
      status: 429,
      message: 'AI usage limit reached right now. Please wait a moment and try again.',
    };
  }
  return {
    status: 502,
    message: 'Unable to reach the AI study helper right now. Please try again shortly.',
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Lightweight security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/ai/status', (_req, res) => {
    const configured = Boolean(getGeminiClient());
    res.json({ available: configured });
  });

  app.post('/api/ai/assist', async (req, res) => {
    const client = getGeminiClient();
    if (!client) {
      res.status(503).json({
        error:
          'The AI Study Helper is not configured on this server yet. All other StudyDesk features work offline without it.',
      });
      return;
    }

    const body = req.body ?? {};
    const mode = String(body.mode || '') as AiMode;
    const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 300) : '';
    const content = typeof body.content === 'string' ? body.content.trim() : '';
    const language = VALID_LANGUAGES.has(body.language) ? body.language : 'en';
    const contextMeta = typeof body.contextMeta === 'string' ? body.contextMeta.trim().slice(0, 4000) : '';
    const questionCount = Number(body.questionCount || 5);
    const days = Number(body.days || 7);
    const dailyHours = Number(body.dailyHours || 2);

    if (!VALID_MODES.has(mode)) {
      res.status(400).json({ error: 'Please select a valid AI study mode.' });
      return;
    }

    if (content.length > MAX_BODY_CHARS) {
      res.status(400).json({ error: 'Input is too long. Please shorten the note and try again.' });
      return;
    }

    if (mode === 'summarize' && content.length < 10) {
      res.status(400).json({ error: 'Please select a note or paste at least a short paragraph to summarize.' });
      return;
    }

    if (mode === 'explain' && topic.length < 2 && content.length < 5) {
      res.status(400).json({ error: 'Please enter a topic or concept you would like explained.' });
      return;
    }

    if (mode === 'mcqs' && topic.length < 2 && content.length < 10) {
      res.status(400).json({ error: 'Please select a note or enter a topic to generate MCQs.' });
      return;
    }

    if (mode === 'study-plan' && topic.length < 2 && contextMeta.length < 2 && content.length < 5) {
      res.status(400).json({ error: 'Please describe your study goal or add courses first.' });
      return;
    }

    const { systemInstruction, userPrompt } = buildPrompt({
      mode,
      topic,
      content,
      language,
      questionCount,
      days,
      dailyHours,
      contextMeta,
    });

    try {
      if (mode === 'mcqs') {
        const interaction = await client.interactions.create({
          model: 'gemini-helium',
          input: userPrompt,
          system_instruction: systemInstruction,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string', description: 'Short quiz title.' },
                questions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      question: { type: 'string', description: 'The MCQ prompt.' },
                      options: {
                        type: 'array',
                        items: { type: 'string' },
                        description: 'Exactly 4 answer choices.',
                      },
                      correctIndex: {
                        type: 'integer',
                        description: 'Zero-based index (0-3) of the correct option.',
                      },
                      explanation: {
                        type: 'string',
                        description: 'Concise reason why the correct answer is right.',
                      },
                    },
                    required: ['question', 'options', 'correctIndex', 'explanation'],
                  },
                },
              },
              required: ['title', 'questions'],
            },
          },
        });

        const rawJson = interaction.output_text?.trim() || '{}';
        let parsed: { title?: string; questions?: Array<Record<string, unknown>> };
        try {
          parsed = JSON.parse(rawJson);
        } catch {
          res.status(502).json({ error: 'Received an unexpected quiz format. Please try again.' });
          return;
        }

        if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
          res.status(502).json({ error: 'No MCQs were generated. Please try providing more detail.' });
          return;
        }

        res.json({ mode, mcqs: parsed });
        return;
      }

      const interaction = await client.interactions.create({
        model: 'gemini-helium',
        input: userPrompt,
        system_instruction: systemInstruction,
        store: false,
      });

      const output = interaction.output_text?.trim();
      if (!output) {
        res.status(502).json({ error: 'The AI returned an empty response. Please try again.' });
        return;
      }

      res.json({ mode, text: output });
    } catch (error) {
      const mapped = mapGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudyDesk server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start StudyDesk server:', err);
  process.exit(1);
});
