import React from 'react';
import { parseNoteBlocks } from '../utils/studyLogic';

interface NoteContentRendererProps {
  content: string;
  className?: string;
}

export function NoteContentRenderer({ content, className = '' }: NoteContentRendererProps) {
  const blocks = parseNoteBlocks(content);

  if (blocks.length === 0) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400 italic">
        No content yet. Start writing headings and bullet points.
      </p>
    );
  }

  return (
    <div className={`space-y-3 ${className}`}>
      {blocks.map((block, idx) => {
        if (block.type === 'h1') {
          return (
            <h2
              key={idx}
              dir={block.dir}
              className={`text-xl font-bold text-slate-900 dark:text-slate-100 pt-2 border-b border-slate-200 dark:border-slate-800 pb-1.5 ${
                block.isUrdu ? 'font-urdu text-right' : 'text-left'
              }`}
            >
              {block.text}
            </h2>
          );
        }
        if (block.type === 'h2') {
          return (
            <h3
              key={idx}
              dir={block.dir}
              className={`text-base font-semibold text-slate-900 dark:text-slate-100 pt-2 ${
                block.isUrdu ? 'font-urdu text-right' : 'text-left'
              }`}
            >
              {block.text}
            </h3>
          );
        }
        if (block.type === 'h3') {
          return (
            <h4
              key={idx}
              dir={block.dir}
              className={`text-sm font-semibold text-slate-800 dark:text-slate-200 pt-1 ${
                block.isUrdu ? 'font-urdu text-right' : 'text-left'
              }`}
            >
              {block.text}
            </h4>
          );
        }
        if (block.type === 'ul') {
          const allRtl = block.items.every((item) => item.dir === 'rtl');
          return (
            <ul
              key={idx}
              dir={allRtl ? 'rtl' : 'ltr'}
              className={`space-y-1.5 ${allRtl ? 'pr-5 list-disc text-right' : 'pl-5 list-disc text-left'}`}
            >
              {block.items.map((item, i) => (
                <li
                  key={i}
                  dir={item.dir}
                  className={`text-[15px] text-slate-700 dark:text-slate-300 ${
                    item.isUrdu ? 'font-urdu-compact leading-[1.95] text-right' : 'leading-relaxed text-left'
                  }`}
                >
                  {item.text}
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          const allRtl = block.items.every((item) => item.dir === 'rtl');
          return (
            <ol
              key={idx}
              dir={allRtl ? 'rtl' : 'ltr'}
              className={`space-y-1.5 ${allRtl ? 'pr-5 list-decimal text-right' : 'pl-5 list-decimal text-left'}`}
            >
              {block.items.map((item, i) => (
                <li
                  key={i}
                  dir={item.dir}
                  className={`text-[15px] text-slate-700 dark:text-slate-300 ${
                    item.isUrdu ? 'font-urdu-compact leading-[1.95] text-right' : 'leading-relaxed text-left'
                  }`}
                >
                  {item.text}
                </li>
              ))}
            </ol>
          );
        }
        return (
          <p
            key={idx}
            dir={block.dir}
            className={`text-[15px] text-slate-700 dark:text-slate-300 ${
              block.isUrdu ? 'font-urdu leading-[2.15] text-right' : 'leading-relaxed text-left'
            }`}
          >
            {block.text}
          </p>
        );
      })}
    </div>
  );
}
