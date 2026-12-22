import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ClipboardList,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { Assignment, AssignmentStatus, Course, Priority, StudyData } from '../types/study';
import {
  formatDisplayDate,
  formatRelativeDueLabel,
  generateId,
  hasUrduScript,
  isOverdue,
  sortAssignments,
  toLocalISODate,
  validateAssignment,
  type ValidationErrors,
} from '../utils/studyLogic';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';

interface AssignmentsViewProps {
  data: StudyData;
  onAddAssignment: (assignment: Assignment) => void;
  onUpdateAssignment: (assignment: Assignment) => void;
  onToggleAssignment: (id: string) => void;
  onDeleteAssignment: (id: string) => void;
}

type StatusFilter = 'all' | 'pending' | 'overdue' | 'done';

export function AssignmentsView({
  data,
  onAddAssignment,
  onUpdateAssignment,
  onToggleAssignment,
  onDeleteAssignment,
}: AssignmentsViewProps) {
  const todayISO = toLocalISODate();
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Assignment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Assignment | null>(null);

  const [form, setForm] = useState({
    title: '',
    courseId: data.courses[0]?.id || '',
    dueDate: todayISO,
    priority: 'medium' as Priority,
    status: 'pending' as AssignmentStatus,
    notes: '',
  });
  const [errors, setErrors] = useState<ValidationErrors>({});

  const courseById = new Map<string, Course>(data.courses.map((c) => [c.id, c]));

  const openAdd = () => {
    setEditing(null);
    setForm({
      title: '',
      courseId: data.courses[0]?.id || '',
      dueDate: todayISO,
      priority: 'medium',
      status: 'pending',
      notes: '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (assignment: Assignment) => {
    setEditing(assignment);
    setForm({
      title: assignment.title,
      courseId: assignment.courseId,
      dueDate: assignment.dueDate,
      priority: assignment.priority,
      status: assignment.status,
      notes: assignment.notes || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateAssignment(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    if (editing) {
      onUpdateAssignment({
        ...editing,
        title: form.title.trim(),
        courseId: form.courseId,
        dueDate: form.dueDate,
        priority: form.priority,
        status: form.status,
        notes: form.notes.trim(),
      });
    } else {
      onAddAssignment({
        id: generateId('asg'),
        title: form.title.trim(),
        courseId: form.courseId,
        dueDate: form.dueDate,
        priority: form.priority,
        status: form.status,
        notes: form.notes.trim(),
      });
    }
    setModalOpen(false);
  };

  const sorted = sortAssignments(data.assignments, todayISO);
  const filtered = sorted.filter((a) => {
    if (filter === 'pending' && a.status !== 'pending') return false;
    if (filter === 'done' && a.status !== 'done') return false;
    if (filter === 'overdue' && !isOverdue(a, todayISO)) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const course = courseById.get(a.courseId);
      const hay = `${a.title} ${course?.name || ''} ${course?.code || ''} ${a.notes || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const overdueCount = data.assignments.filter((a) => isOverdue(a, todayISO)).length;
  const pendingCount = data.assignments.filter((a) => a.status === 'pending').length;
  const doneCount = data.assignments.filter((a) => a.status === 'done').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Assignments
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {pendingCount} pending · {overdueCount} overdue · {doneCount} completed
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          disabled={data.courses.length === 0}
          className="min-h-[42px] px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Assignment</span>
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter assignments by status"
          className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl overflow-x-auto"
        >
          {(
            [
              { id: 'all', label: `All (${data.assignments.length})` },
              { id: 'pending', label: `Pending (${pendingCount})` },
              { id: 'overdue', label: `Overdue (${overdueCount})` },
              { id: 'done', label: `Done (${doneCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search assignments…"
            aria-label="Search assignments"
            className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* List */}
      {data.courses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-12 text-center">
          <ClipboardList className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Add a course first
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Assignments belong to courses. Add your first course to start tracking deadlines.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-12 text-center">
          <ClipboardList className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {data.assignments.length === 0 ? 'No assignments yet' : 'No matching assignments'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            {data.assignments.length === 0
              ? 'Keep track of homework, labs, and project deadlines with clear overdue alerts.'
              : 'Try changing the status filter or search query.'}
          </p>
        </div>
      ) : (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
          {filtered.map((asg) => {
            const course = courseById.get(asg.courseId);
            const overdue = isOverdue(asg, todayISO);
            const rel = formatRelativeDueLabel(asg.dueDate, asg.status, todayISO);
            const priorityText =
              asg.priority === 'high' ? 'High' : asg.priority === 'medium' ? 'Medium' : 'Low';
            const priorityClass =
              asg.priority === 'high'
                ? 'text-red-600 dark:text-red-400'
                : asg.priority === 'medium'
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-slate-500 dark:text-slate-400';

            return (
              <div
                key={asg.id}
                className={`px-4 sm:px-5 py-4 flex items-start gap-3 transition-colors ${
                  overdue
                    ? 'bg-red-50/70 dark:bg-red-950/25'
                    : asg.status === 'done'
                    ? 'bg-slate-50/50 dark:bg-slate-900/60'
                    : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleAssignment(asg.id)}
                  aria-label={
                    asg.status === 'done'
                      ? `Mark "${asg.title}" as pending`
                      : `Mark "${asg.title}" as done`
                  }
                  className="min-h-[40px] min-w-[40px] -ml-2 -mt-1 flex items-center justify-center rounded-lg text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors shrink-0"
                >
                  {asg.status === 'done' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3
                      className={`text-sm sm:text-base font-semibold ${
                        asg.status === 'done'
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      } ${hasUrduScript(asg.title) ? 'font-urdu-compact' : ''}`}
                    >
                      {asg.title}
                    </h3>
                    <span
                      className={`text-xs font-medium tabular-nums shrink-0 ${
                        overdue
                          ? 'text-red-600 dark:text-red-400'
                          : asg.status === 'done'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {rel}
                    </span>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{course?.code || 'COURSE'}</span>
                    <span aria-hidden="true">·</span>
                    <span>Due {formatDisplayDate(asg.dueDate)}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-medium ${priorityClass}`}>{priorityText} priority</span>
                    <span aria-hidden="true">·</span>
                    <span>{asg.status === 'done' ? 'Done' : 'Pending'}</span>
                  </div>

                  {asg.notes && (
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {asg.notes}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0 -mr-1">
                  <button
                    type="button"
                    onClick={() => openEdit(asg)}
                    aria-label={`Edit "${asg.title}"`}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(asg)}
                    aria-label={`Delete "${asg.title}"`}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit Assignment' : 'Add Assignment'}
        description="Set the due date, priority, and completion status."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="asg-title" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Title
            </label>
            <input
              id="asg-title"
              type="text"
              value={form.title}
              onChange={(e) => {
                setForm({ ...form, title: e.target.value });
                setErrors({ ...errors, title: '' });
              }}
              placeholder="e.g. Lab Report 3"
              className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
            {errors.title && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="asg-course" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Course
              </label>
              <select
                id="asg-course"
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
              <label htmlFor="asg-due" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Due Date
              </label>
              <input
                id="asg-due"
                type="date"
                value={form.dueDate}
                onChange={(e) => {
                  setForm({ ...form, dueDate: e.target.value });
                  setErrors({ ...errors, dueDate: '' });
                }}
                className="w-full min-h-[42px] px-3 py-2 text-sm tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
              {errors.dueDate && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.dueDate}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="asg-priority" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Priority
              </label>
              <select
                id="asg-priority"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div>
              <label htmlFor="asg-status" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Status
              </label>
              <select
                id="asg-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as AssignmentStatus })}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              >
                <option value="pending">Pending</option>
                <option value="done">Done</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="asg-notes" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Details (Optional)
            </label>
            <textarea
              id="asg-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Submission instructions or requirements"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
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
              {editing ? 'Save Changes' : 'Add Assignment'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Assignment"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Assignment"
        onConfirm={() => {
          if (deleteTarget) onDeleteAssignment(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
