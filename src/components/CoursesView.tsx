import React, { useState } from 'react';
import { BookOpen, FileDown, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Course, StudyData } from '../types/study';
import { generateId, validateCourse, type ValidationErrors } from '../utils/studyLogic';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';

interface CoursesViewProps {
  data: StudyData;
  onAddCourse: (course: Course) => void;
  onUpdateCourse: (course: Course) => void;
  onDeleteCourse: (courseId: string) => void;
  onExportCourseNotesPdf: (course: Course) => void;
}

const EMPTY_FORM = {
  name: '',
  code: '',
  teacher: '',
  credits: '3',
};

export function CoursesView({
  data,
  onAddCourse,
  onUpdateCourse,
  onDeleteCourse,
  onExportCourseNotesPdf,
}: CoursesViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (course: Course) => {
    setEditing(course);
    setForm({
      name: course.name,
      code: course.code,
      teacher: course.teacher,
      credits: String(course.credits),
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCourse(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    if (editing) {
      onUpdateCourse({
        ...editing,
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        teacher: form.teacher.trim(),
        credits: Number(form.credits),
      });
    } else {
      onAddCourse({
        id: generateId('crs'),
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        teacher: form.teacher.trim(),
        credits: Number(form.credits),
        createdAt: new Date().toISOString(),
      });
    }
    setModalOpen(false);
  };

  const totalCredits = data.courses.reduce((sum, c) => sum + c.credits, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Courses
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {data.courses.length} {data.courses.length === 1 ? 'course' : 'courses'} · {totalCredits} total credit hours
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="min-h-[42px] px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Course</span>
        </button>
      </div>

      {data.courses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-12 text-center">
          <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            No courses added yet
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Add your semester courses to link weekly classes, assignments, and structured notes.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-5 min-h-[42px] px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add First Course</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.courses.map((course) => {
            const notesCount = data.notes.filter((n) => n.courseId === course.id).length;
            const pendingCount = data.assignments.filter(
              (a) => a.courseId === course.id && a.status === 'pending'
            ).length;
            const classesCount = data.classes.filter((c) => c.courseId === course.id).length;

            return (
              <article
                key={course.id}
                className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-mono font-medium text-blue-600 dark:text-blue-400">
                        {course.code} · {course.credits} {course.credits === 1 ? 'Credit' : 'Credits'}
                      </div>
                      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1 leading-snug">
                        {course.name}
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                        {course.teacher}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {classesCount} {classesCount === 1 ? 'class' : 'classes'} · {pendingCount} pending{' '}
                    {pendingCount === 1 ? 'task' : 'tasks'} · {notesCount}{' '}
                    {notesCount === 1 ? 'note' : 'notes'}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={notesCount === 0}
                    onClick={() => onExportCourseNotesPdf(course)}
                    aria-label={`Export all notes PDF for ${course.name}`}
                    className="min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>All Notes PDF</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(course)}
                      aria-label={`Edit ${course.name}`}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(course)}
                      aria-label={`Delete ${course.name}`}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Course Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit Course' : 'Add Course'}
        description="Enter your course details, instructor name, and credit hours."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="course-name" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Course Name
            </label>
            <input
              id="course-name"
              type="text"
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
                setErrors({ ...errors, name: '' });
              }}
              placeholder="e.g. Linear Algebra"
              className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
            {errors.name && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.name}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="course-code" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Course Code
              </label>
              <input
                id="course-code"
                type="text"
                value={form.code}
                onChange={(e) => {
                  setForm({ ...form, code: e.target.value });
                  setErrors({ ...errors, code: '' });
                }}
                placeholder="e.g. MATH-201"
                className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
              {errors.code && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.code}</p>}
            </div>

            <div>
              <label htmlFor="course-credits" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Credit Hours
              </label>
              <input
                id="course-credits"
                type="number"
                step="0.5"
                min="0.5"
                max="12"
                value={form.credits}
                onChange={(e) => {
                  setForm({ ...form, credits: e.target.value });
                  setErrors({ ...errors, credits: '' });
                }}
                className="w-full min-h-[42px] px-3.5 py-2 text-sm tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
              {errors.credits && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.credits}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="course-teacher" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Teacher Name
            </label>
            <input
              id="course-teacher"
              type="text"
              value={form.teacher}
              onChange={(e) => {
                setForm({ ...form, teacher: e.target.value });
                setErrors({ ...errors, teacher: '' });
              }}
              placeholder="e.g. Dr. Nadia Siddiqui"
              className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
            {errors.teacher && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.teacher}</p>}
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[42px] px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors"
            >
              {editing ? 'Save Changes' : 'Add Course'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Course"
        message={
          deleteTarget
            ? (() => {
                const cCount = data.classes.filter((c) => c.courseId === deleteTarget.id).length;
                const aCount = data.assignments.filter((a) => a.courseId === deleteTarget.id).length;
                const nCount = data.notes.filter((n) => n.courseId === deleteTarget.id).length;
                return `Delete "${deleteTarget.name}" (${deleteTarget.code})? This will also remove ${cCount} timetable ${cCount === 1 ? 'class' : 'classes'}, ${aCount} ${aCount === 1 ? 'assignment' : 'assignments'}, and ${nCount} ${nCount === 1 ? 'note' : 'notes'} linked to it.`;
              })()
            : ''
        }
        confirmLabel="Delete Course"
        onConfirm={() => {
          if (deleteTarget) onDeleteCourse(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
