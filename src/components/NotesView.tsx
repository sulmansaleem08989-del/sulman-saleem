import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileDown,
  FileText,
  Heading2,
  List,
  ListOrdered,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { Course, StudyData, StudyNote } from '../types/study';
import {
  detectTextDirection,
  formatDisplayDate,
  generateId,
  hasUrduScript,
  validateNote,
  type ValidationErrors,
} from '../utils/studyLogic';
import { NoteContentRenderer } from './NoteContentRenderer';
import { ConfirmDialog } from './ConfirmDialog';

interface NotesViewProps {
  data: StudyData;
  selectedNoteId: string | null;
  onSelectNote: (id: string | null) => void;
  onAddNote: (note: StudyNote) => void;
  onUpdateNote: (note: StudyNote) => void;
  onDeleteNote: (id: string) => void;
  onExportNotePdf: (note: StudyNote) => void;
  onExportCourseNotesPdf: (course: Course) => void;
  onSendToAi: (note: StudyNote, mode: 'summarize' | 'mcqs') => void;
}

export function NotesView({
  data,
  selectedNoteId,
  onSelectNote,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onExportNotePdf,
  onExportCourseNotesPdf,
  onSendToAi,
}: NotesViewProps) {
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [creatingNew, setCreatingNew] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<StudyNote | null>(null);
  const [editorTab, setEditorTab] = useState<'write' | 'preview'>('write');

  const [form, setForm] = useState({
    title: '',
    courseId: data.courses[0]?.id || '',
    topic: '',
    content: '',
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const courseById = useMemo(
    () => new Map<string, Course>(data.courses.map((c) => [c.id, c])),
    [data.courses]
  );

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...data.notes]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .filter((note) => {
        if (courseFilter !== 'all' && note.courseId !== courseFilter) return false;
        if (!q) return true;
        const course = courseById.get(note.courseId);
        const hay = `${note.title} ${note.topic} ${note.content} ${course?.name || ''} ${course?.code || ''}`.toLowerCase();
        return hay.includes(q);
      });
  }, [data.notes, courseFilter, search, courseById]);

  const activeNote = useMemo(
    () => data.notes.find((n) => n.id === selectedNoteId) || filteredNotes[0] || null,
    [data.notes, selectedNoteId, filteredNotes]
  );

  useEffect(() => {
    if (!creatingNew && !isEditing && activeNote && activeNote.id !== selectedNoteId) {
      onSelectNote(activeNote.id);
    }
  }, [activeNote, creatingNew, isEditing, selectedNoteId, onSelectNote]);

  const startNewNote = () => {
    setCreatingNew(true);
    setIsEditing(true);
    setEditorTab('write');
    setForm({
      title: '',
      courseId: courseFilter !== 'all' ? courseFilter : data.courses[0]?.id || '',
      topic: '',
      content: '',
    });
    setErrors({});
  };

  const startEditNote = (note: StudyNote) => {
    setCreatingNew(false);
    setIsEditing(true);
    setEditorTab('write');
    setForm({
      title: note.title,
      courseId: note.courseId,
      topic: note.topic,
      content: note.content,
    });
    setErrors({});
    onSelectNote(note.id);
  };

  const insertSnippet = (prefix: string) => {
    const el = textareaRef.current;
    if (!el) {
      setForm((prev) => ({
        ...prev,
        content: prev.content ? `${prev.content}\n${prefix}` : prefix,
      }));
      return;
    }
    const start = el.selectionStart ?? form.content.length;
    const end = el.selectionEnd ?? form.content.length;
    const before = form.content.slice(0, start);
    const selected = form.content.slice(start, end);
    const after = form.content.slice(end);
    const needsNewline = before.length > 0 && !before.endsWith('\n');
    const insertion = `${needsNewline ? '\n' : ''}${prefix}${selected}`;
    const nextContent = `${before}${insertion}${after}`;
    setForm((prev) => ({ ...prev, content: nextContent }));
    setErrors((prev) => ({ ...prev, content: '' }));
    requestAnimationFrame(() => {
      el.focus();
      const cursor = before.length + insertion.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateNote(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    const nowISO = new Date().toISOString();
    if (creatingNew) {
      const created: StudyNote = {
        id: generateId('note'),
        courseId: form.courseId,
        topic: form.topic.trim(),
        title: form.title.trim(),
        content: form.content.trim(),
        createdAt: nowISO,
        updatedAt: nowISO,
      };
      onAddNote(created);
      onSelectNote(created.id);
    } else if (activeNote) {
      onUpdateNote({
        ...activeNote,
        courseId: form.courseId,
        topic: form.topic.trim(),
        title: form.title.trim(),
        content: form.content.trim(),
        updatedAt: nowISO,
      });
    }
    setCreatingNew(false);
    setIsEditing(false);
  };

  const selectedCourseForFilter = courseFilter !== 'all' ? courseById.get(courseFilter) : null;
  const activeCourse = activeNote ? courseById.get(activeNote.courseId) : undefined;
  const contentDir = detectTextDirection(form.content);
  const titleDir = detectTextDirection(form.title);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Notes
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {data.notes.length} {data.notes.length === 1 ? 'note' : 'notes'} · Supports English &amp; Urdu (RTL) with clean PDF export
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedCourseForFilter && filteredNotes.length > 0 && (
            <button
              type="button"
              onClick={() => onExportCourseNotesPdf(selectedCourseForFilter)}
              className="min-h-[42px] px-3.5 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <FileDown className="w-4 h-4" />
              <span>Course PDF</span>
            </button>
          )}
          <button
            type="button"
            onClick={startNewNote}
            disabled={data.courses.length === 0}
            className="min-h-[42px] px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>New Note</span>
          </button>
        </div>
      </div>

      {data.courses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-12 text-center">
          <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Add a course first
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Create your courses before organizing lecture notes and exporting PDFs.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar List */}
          <aside className="lg:col-span-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes or Urdu text…"
                aria-label="Search notes"
                className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              aria-label="Filter notes by course"
              className="w-full min-h-[40px] px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            >
              <option value="all">All courses ({data.notes.length})</option>
              {data.courses.map((course) => {
                const count = data.notes.filter((n) => n.courseId === course.id).length;
                return (
                  <option key={course.id} value={course.id}>
                    {course.code} — {course.name} ({count})
                  </option>
                );
              })}
            </select>

            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
              {filteredNotes.length === 0 ? (
                <div className="p-6 text-center">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {data.notes.length === 0 ? 'No notes written yet.' : 'No notes match your search.'}
                  </p>
                </div>
              ) : (
                filteredNotes.map((note) => {
                  const course = courseById.get(note.courseId);
                  const isSelected = !creatingNew && activeNote?.id === note.id;
                  const urduTitle = hasUrduScript(note.title);
                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => {
                        setCreatingNew(false);
                        setIsEditing(false);
                        onSelectNote(note.id);
                      }}
                      className={`w-full text-left px-4 py-3.5 transition-colors block ${
                        isSelected
                          ? 'bg-blue-50/80 dark:bg-blue-950/35'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono">{course?.code || 'COURSE'}</span>
                        <span className="tabular-nums">{formatDisplayDate(note.updatedAt.slice(0, 10))}</span>
                      </div>
                      <div
                        dir={urduTitle ? 'rtl' : 'ltr'}
                        className={`mt-1 text-sm font-semibold truncate ${
                          isSelected
                            ? 'text-blue-700 dark:text-blue-300'
                            : 'text-slate-900 dark:text-slate-100'
                        } ${urduTitle ? 'font-urdu-compact text-right' : ''}`}
                      >
                        {note.title}
                      </div>
                      <div
                        dir={detectTextDirection(note.topic)}
                        className={`mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate ${
                          hasUrduScript(note.topic) ? 'font-urdu-compact text-right' : ''
                        }`}
                      >
                        {note.topic}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Main Reader / Editor Pane */}
          <section className="lg:col-span-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            {isEditing ? (
              <form onSubmit={handleSave} noValidate className="p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {creatingNew ? 'New Study Note' : 'Edit Note'}
                  </h2>
                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setEditorTab('write')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                        editorTab === 'write'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Write
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorTab('preview')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                        editorTab === 'preview'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Preview
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="note-course" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                      Course
                    </label>
                    <select
                      id="note-course"
                      value={form.courseId}
                      onChange={(e) => {
                        setForm({ ...form, courseId: e.target.value });
                        setErrors({ ...errors, courseId: '' });
                      }}
                      className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                    >
                      {data.courses.map((course) => (
                        <option key={course.id} value={course.id}>
                          {course.code} — {course.name}
                        </option>
                      ))}
                    </select>
                    {errors.courseId && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.courseId}</p>}
                  </div>

                  <div>
                    <label htmlFor="note-topic" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                      Topic
                    </label>
                    <input
                      id="note-topic"
                      type="text"
                      dir={detectTextDirection(form.topic)}
                      value={form.topic}
                      onChange={(e) => {
                        setForm({ ...form, topic: e.target.value });
                        setErrors({ ...errors, topic: '' });
                      }}
                      placeholder="e.g. Newton's Laws or فلسفۂ خودی"
                      className={`w-full min-h-[42px] px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 ${
                        hasUrduScript(form.topic) ? 'font-urdu-compact' : ''
                      }`}
                    />
                    {errors.topic && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.topic}</p>}
                  </div>
                </div>

                <div>
                  <label htmlFor="note-title" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                    Note Title
                  </label>
                  <input
                    id="note-title"
                    type="text"
                    dir={titleDir}
                    value={form.title}
                    onChange={(e) => {
                      setForm({ ...form, title: e.target.value });
                      setErrors({ ...errors, title: '' });
                    }}
                    placeholder="e.g. Binary Search Trees or علامہ اقبال کا تصورِ خودی"
                    className={`w-full min-h-[42px] px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 ${
                      hasUrduScript(form.title) ? 'font-urdu-compact' : ''
                    }`}
                  />
                  {errors.title && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.title}</p>}
                </div>

                {editorTab === 'write' ? (
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <label htmlFor="note-content" className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        Content (English &amp; Urdu supported)
                      </label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => insertSnippet('## ')}
                          title="Insert heading"
                          aria-label="Insert heading"
                          className="min-h-[32px] px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
                        >
                          <Heading2 className="w-3.5 h-3.5" />
                          <span>Heading</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => insertSnippet('- ')}
                          title="Insert bullet point"
                          aria-label="Insert bullet point"
                          className="min-h-[32px] px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
                        >
                          <List className="w-3.5 h-3.5" />
                          <span>Bullet</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => insertSnippet('1. ')}
                          title="Insert numbered item"
                          aria-label="Insert numbered item"
                          className="min-h-[32px] px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
                        >
                          <ListOrdered className="w-3.5 h-3.5" />
                          <span>Number</span>
                        </button>
                      </div>
                    </div>
                    <textarea
                      ref={textareaRef}
                      id="note-content"
                      rows={12}
                      dir={contentDir}
                      value={form.content}
                      onChange={(e) => {
                        setForm({ ...form, content: e.target.value });
                        setErrors({ ...errors, content: '' });
                      }}
                      placeholder={'## Heading\n- Key point in English\n- اردو میں اہم نکتہ'}
                      className={`w-full px-3.5 py-3 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 leading-relaxed ${
                        hasUrduScript(form.content) ? 'font-urdu-compact' : ''
                      }`}
                    />
                    {errors.content && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.content}</p>}
                  </div>
                ) : (
                  <div className="min-h-[260px] p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40">
                    <NoteContentRenderer content={form.content} />
                  </div>
                )}

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      setCreatingNew(false);
                    }}
                    className="min-h-[42px] px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[42px] px-5 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                  >
                    {creatingNew ? 'Save Note' : 'Save Changes'}
                  </button>
                </div>
              </form>
            ) : activeNote ? (
              <div>
                <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {activeCourse?.code || 'COURSE'} · {activeCourse?.name || 'Course'} · {activeCourse?.teacher || 'Instructor'}
                    </span>
                    <span className="tabular-nums">
                      Updated {formatDisplayDate(activeNote.updatedAt.slice(0, 10))}
                    </span>
                  </div>

                  <h2
                    dir={detectTextDirection(activeNote.title)}
                    className={`mt-2 text-2xl font-bold text-slate-900 dark:text-slate-50 ${
                      hasUrduScript(activeNote.title) ? 'font-urdu text-right' : ''
                    }`}
                  >
                    {activeNote.title}
                  </h2>

                  <p
                    dir={detectTextDirection(activeNote.topic)}
                    className={`mt-1 text-sm text-slate-600 dark:text-slate-400 ${
                      hasUrduScript(activeNote.topic) ? 'font-urdu-compact text-right' : ''
                    }`}
                  >
                    Topic: {activeNote.topic}
                  </p>

                  {/* Action Toolbar */}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEditNote(activeNote)}
                      className="min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportNotePdf(activeNote)}
                      className="min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>Save PDF</span>
                    </button>
                    {activeCourse && (
                      <button
                        type="button"
                        onClick={() => onExportCourseNotesPdf(activeCourse)}
                        className="min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>All Course Notes PDF</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSendToAi(activeNote, 'summarize')}
                      className="min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950/50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>AI Summarize</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(activeNote)}
                      aria-label={`Delete note "${activeNote.title}"`}
                      className="min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <NoteContentRenderer content={activeNote.content} />
                </div>
              </div>
            ) : (
              <div className="p-12 text-center">
                <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  No note selected
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Pick a note from the list or start a new note in English or Urdu.
                </p>
                <button
                  type="button"
                  onClick={startNewNote}
                  className="mt-5 min-h-[42px] px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Write First Note</span>
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Note"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Note"
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteNote(deleteTarget.id);
            if (selectedNoteId === deleteTarget.id) onSelectNote(null);
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
