import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarRange,
  CheckCircle2,
  FileText,
  HelpCircle,
  Loader2,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { AiLanguage, AiMode, Course, McqQuiz, StudyData, StudyNote } from '../types/study';
import { detectTextDirection, hasUrduScript } from '../utils/studyLogic';
import { NoteContentRenderer } from './NoteContentRenderer';

interface AiHelperViewProps {
  data: StudyData;
  initialNoteId?: string | null;
  initialMode?: AiMode;
  onConsumeInitial?: () => void;
  onSaveAsNote: (note: { title: string; topic: string; courseId: string; content: string }) => void;
}

const MODE_OPTIONS: Array<{ id: AiMode; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'summarize', label: 'Summarize Note', desc: 'Turn long notes into crisp exam revision points', icon: FileText },
  { id: 'explain', label: 'Explain Simply', desc: 'Break down any concept with everyday analogies', icon: BookOpen },
  { id: 'mcqs', label: 'Make MCQs', desc: 'Practice with interactive multiple-choice quizzes', icon: HelpCircle },
  { id: 'study-plan', label: 'Study Plan', desc: 'Build a realistic day-by-day revision schedule', icon: CalendarRange },
];

export function AiHelperView({
  data,
  initialNoteId,
  initialMode,
  onConsumeInitial,
  onSaveAsNote,
}: AiHelperViewProps) {
  const [mode, setMode] = useState<AiMode>(initialMode || 'summarize');
  const [language, setLanguage] = useState<AiLanguage>('en');
  const [selectedNoteId, setSelectedNoteId] = useState<string>(initialNoteId || '');
  const [topic, setTopic] = useState('');
  const [content, setContent] = useState('');
  const [questionCount, setQuestionCount] = useState(5);
  const [days, setDays] = useState(7);
  const [dailyHours, setDailyHours] = useState(2);

  const [serverAvailable, setServerAvailable] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultText, setResultText] = useState<string | null>(null);
  const [mcqQuiz, setMcqQuiz] = useState<McqQuiz | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [showExplanations, setShowExplanations] = useState(false);

  const courseById = new Map<string, Course>(data.courses.map((c) => [c.id, c]));

  useEffect(() => {
    fetch('/api/ai/status')
      .then((res) => (res.ok ? res.json() : { available: false }))
      .then((json) => setServerAvailable(Boolean(json?.available)))
      .catch(() => setServerAvailable(false));
  }, []);

  useEffect(() => {
    if (initialMode) setMode(initialMode);
    if (initialNoteId) {
      const note = data.notes.find((n) => n.id === initialNoteId);
      if (note) {
        setSelectedNoteId(note.id);
        setTopic(note.topic);
        setContent(note.content);
        if (hasUrduScript(note.content)) setLanguage('bilingual');
      }
    }
    if (initialNoteId || initialMode) {
      onConsumeInitial?.();
    }
  }, [initialNoteId, initialMode, data.notes, onConsumeInitial]);

  const handleNotePick = (noteId: string) => {
    setSelectedNoteId(noteId);
    const note = data.notes.find((n) => n.id === noteId);
    if (note) {
      setTopic(note.topic);
      setContent(note.content);
    }
    setError(null);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResultText(null);
    setMcqQuiz(null);
    setSelectedAnswers({});
    setShowExplanations(false);

    if (mode === 'summarize' && content.trim().length < 10) {
      setError('Select a saved note or paste at least a short paragraph to summarize.');
      return;
    }
    if (mode === 'explain' && topic.trim().length < 2 && content.trim().length < 5) {
      setError('Enter the topic you want explained.');
      return;
    }
    if (mode === 'mcqs' && topic.trim().length < 2 && content.trim().length < 10) {
      setError('Select a note or enter a topic to generate practice MCQs.');
      return;
    }

    const pickedNote: StudyNote | undefined = data.notes.find((n) => n.id === selectedNoteId);
    const pickedCourse = pickedNote ? courseById.get(pickedNote.courseId) : undefined;

    let contextMeta = '';
    if (mode === 'study-plan') {
      const courseSummary = data.courses
        .map((c) => `${c.code} ${c.name} (${c.credits} cr)`)
        .join('; ');
      const pendingSummary = data.assignments
        .filter((a) => a.status === 'pending')
        .map((a) => `${a.title} (due ${a.dueDate}, ${a.priority})`)
        .join('; ');
      contextMeta = [
        courseSummary ? `Courses: ${courseSummary}` : '',
        pendingSummary ? `Pending assignments: ${pendingSummary}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    } else if (pickedCourse) {
      contextMeta = `${pickedCourse.code} — ${pickedCourse.name} (${pickedCourse.teacher})`;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          topic,
          content,
          language,
          questionCount,
          days,
          dailyHours,
          contextMeta,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error || 'Could not generate a response right now.');
        return;
      }
      if (json.mcqs) {
        setMcqQuiz(json.mcqs as McqQuiz);
      } else if (typeof json.text === 'string') {
        setResultText(json.text);
      }
    } catch {
      setError('Unable to reach the AI study helper. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveResultAsNote = () => {
    if (!resultText) return;
    const pickedNote = data.notes.find((n) => n.id === selectedNoteId);
    const targetCourseId = pickedNote?.courseId || data.courses[0]?.id;
    if (!targetCourseId) return;

    const label =
      mode === 'summarize'
        ? 'Summary'
        : mode === 'explain'
        ? 'Simple Explanation'
        : 'Study Plan';
    onSaveAsNote({
      title: `${topic || label} — ${label}`,
      topic: topic || label,
      courseId: targetCourseId,
      content: resultText,
    });
  };

  const quizScore = mcqQuiz
    ? mcqQuiz.questions.reduce(
        (acc, q, idx) => acc + (selectedAnswers[idx] === q.correctIndex ? 1 : 0),
        0
      )
    : 0;

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          AI Study Helper
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Summarize notes, understand tough concepts in simple words, generate MCQs, and plan your exam prep.
        </p>
      </div>

      {serverAvailable === false && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-amber-200 dark:border-amber-900/70 bg-amber-50 dark:bg-amber-950/30 text-sm text-amber-900 dark:text-amber-200">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-medium">AI Helper is currently offline on this server.</p>
            <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
              All other StudyDesk features (courses, timetable, assignments, English &amp; Urdu notes, PDF export, and JSON backup) continue to work offline in your browser.
            </p>
          </div>
        </div>
      )}

      {/* Mode Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {MODE_OPTIONS.map((item) => {
          const Icon = item.icon;
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMode(item.id);
                setError(null);
              }}
              className={`text-left p-4 rounded-xl border transition-colors ${
                active
                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/35 dark:border-blue-500'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <Icon
                className={`w-5 h-5 ${
                  active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              />
              <div className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {item.label}
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 leading-snug">
                {item.desc}
              </div>
            </button>
          );
        })}
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleGenerate}
        className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.notes.length > 0 && mode !== 'study-plan' && (
            <div>
              <label htmlFor="ai-note-pick" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Load from Saved Note (Optional)
              </label>
              <select
                id="ai-note-pick"
                value={selectedNoteId}
                onChange={(e) => handleNotePick(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              >
                <option value="">Choose a note…</option>
                {data.notes.map((note) => {
                  const crs = courseById.get(note.courseId);
                  return (
                    <option key={note.id} value={note.id}>
                      {crs ? `${crs.code}: ` : ''}{note.title}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="ai-lang" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Output Language
            </label>
            <select
              id="ai-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value as AiLanguage)}
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            >
              <option value="en">English</option>
              <option value="ur">Urdu (اردو)</option>
              <option value="bilingual">Bilingual (English + Urdu)</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="ai-topic" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            {mode === 'study-plan' ? 'Study Goal / Exam Target' : 'Topic'}
          </label>
          <input
            id="ai-topic"
            type="text"
            dir={detectTextDirection(topic)}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder={
              mode === 'study-plan'
                ? 'e.g. Midterm exams next week covering Data Structures and Physics'
                : 'e.g. AVL tree rotations or علامہ اقبال کا تصورِ خودی'
            }
            className={`w-full min-h-[42px] px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 ${
              hasUrduScript(topic) ? 'font-urdu-compact' : ''
            }`}
          />
        </div>

        {mode === 'mcqs' && (
          <div className="max-w-xs">
            <label htmlFor="ai-qcount" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Number of MCQs
            </label>
            <select
              id="ai-qcount"
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              <option value={3}>3 questions</option>
              <option value={5}>5 questions</option>
              <option value={8}>8 questions</option>
              <option value={10}>10 questions</option>
            </select>
          </div>
        )}

        {mode === 'study-plan' && (
          <div className="grid grid-cols-2 gap-4 max-w-md">
            <div>
              <label htmlFor="ai-days" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Days Available
              </label>
              <input
                id="ai-days"
                type="number"
                min={1}
                max={30}
                value={days}
                onChange={(e) => setDays(Math.max(1, Math.min(30, Number(e.target.value) || 7)))}
                className="w-full min-h-[42px] px-3.5 py-2 text-sm tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="ai-hours" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Hours per Day
              </label>
              <input
                id="ai-hours"
                type="number"
                min={1}
                max={10}
                value={dailyHours}
                onChange={(e) => setDailyHours(Math.max(1, Math.min(10, Number(e.target.value) || 2)))}
                className="w-full min-h-[42px] px-3.5 py-2 text-sm tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="ai-content" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            {mode === 'study-plan'
              ? 'Extra Syllabus Notes (Optional — your courses & deadlines are included automatically)'
              : 'Note Text / Source Material'}
          </label>
          <textarea
            id="ai-content"
            rows={5}
            dir={detectTextDirection(content)}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              mode === 'study-plan'
                ? 'List weak chapters, exam dates, or preferred study hours…'
                : 'Paste your lecture notes in English or Urdu…'
            }
            className={`w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 leading-relaxed ${
              hasUrduScript(content) ? 'font-urdu-compact' : ''
            }`}
          />
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs sm:text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="min-h-[42px] px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {loading
                ? 'Generating…'
                : mode === 'summarize'
                ? 'Summarize Note'
                : mode === 'explain'
                ? 'Explain Topic'
                : mode === 'mcqs'
                ? 'Generate MCQs'
                : 'Create Study Plan'}
            </span>
          </button>
        </div>
      </form>

      {/* Output Area: Text */}
      {resultText && (
        <section className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              AI Response
            </h2>
            {data.courses.length > 0 && (
              <button
                type="button"
                onClick={handleSaveResultAsNote}
                className="min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Save to Notes
              </button>
            )}
          </div>
          <NoteContentRenderer content={resultText} />
        </section>
      )}

      {/* Output Area: Interactive MCQs */}
      {mcqQuiz && (
        <section className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {mcqQuiz.title || 'Practice Quiz'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                Answered {Object.keys(selectedAnswers).length} of {mcqQuiz.questions.length}
                {showExplanations ? ` · Score: ${quizScore}/${mcqQuiz.questions.length}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowExplanations((prev) => !prev)}
              className="min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors whitespace-nowrap"
            >
              {showExplanations ? 'Hide Answers' : 'Check Answers'}
            </button>
          </div>

          <div className="space-y-6">
            {mcqQuiz.questions.map((q, qIdx) => {
              const chosen = selectedAnswers[qIdx];
              const qUrdu = hasUrduScript(q.question);
              return (
                <div key={qIdx} className="space-y-2.5">
                  <p
                    dir={detectTextDirection(q.question)}
                    className={`text-sm font-semibold text-slate-900 dark:text-slate-100 ${
                      qUrdu ? 'font-urdu-compact text-right' : ''
                    }`}
                  >
                    {qIdx + 1}. {q.question}
                  </p>
                  <div className="space-y-2">
                    {q.options.map((opt, optIdx) => {
                      const isChosen = chosen === optIdx;
                      const isCorrect = optIdx === q.correctIndex;
                      let stateClass =
                        'border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500';
                      if (showExplanations) {
                        if (isCorrect) {
                          stateClass =
                            'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200';
                        } else if (isChosen && !isCorrect) {
                          stateClass =
                            'border-red-500 bg-red-50/80 dark:bg-red-950/35 text-red-900 dark:text-red-200';
                        }
                      } else if (isChosen) {
                        stateClass =
                          'border-blue-600 bg-blue-50/80 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200';
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() =>
                            setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                          }
                          dir={detectTextDirection(opt)}
                          className={`w-full text-left px-3.5 py-2.5 text-sm rounded-lg border flex items-center justify-between gap-2 transition-colors ${stateClass} ${
                            hasUrduScript(opt) ? 'font-urdu-compact' : ''
                          }`}
                        >
                          <span>{opt}</span>
                          {showExplanations && isCorrect && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                          {showExplanations && isChosen && !isCorrect && (
                            <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {showExplanations && q.explanation && (
                    <p
                      dir={detectTextDirection(q.explanation)}
                      className={`text-xs text-slate-600 dark:text-slate-400 pt-1 ${
                        hasUrduScript(q.explanation) ? 'font-urdu-compact text-right' : ''
                      }`}
                    >
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
