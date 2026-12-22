import React, { useState } from 'react';
import { CalendarDays, Pencil, Plus, Trash2 } from 'lucide-react';
import type { ClassSession, Course, DayOfWeek, StudyData } from '../types/study';
import {
  DAYS_OF_WEEK,
  formatTime12h,
  generateId,
  getTodayDayName,
  sortClassesByTime,
  validateClassSession,
  type ValidationErrors,
} from '../utils/studyLogic';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';

interface TimetableViewProps {
  data: StudyData;
  onAddClass: (session: ClassSession) => void;
  onUpdateClass: (session: ClassSession) => void;
  onDeleteClass: (classId: string) => void;
}

export function TimetableView({
  data,
  onAddClass,
  onUpdateClass,
  onDeleteClass,
}: TimetableViewProps) {
  const todayDay = getTodayDayName();
  const [selectedDay, setSelectedDay] = useState<DayOfWeek | 'All'>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ClassSession | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClassSession | null>(null);

  const [form, setForm] = useState({
    courseId: data.courses[0]?.id || '',
    teacher: data.courses[0]?.teacher || '',
    day: todayDay,
    startTime: '09:00',
    endTime: '10:30',
    room: '',
  });
  const [errors, setErrors] = useState<ValidationErrors>({});

  const courseById = new Map<string, Course>(data.courses.map((c) => [c.id, c]));

  const openAdd = (presetDay?: DayOfWeek) => {
    const firstCourse = data.courses[0];
    setEditing(null);
    setForm({
      courseId: firstCourse?.id || '',
      teacher: firstCourse?.teacher || '',
      day: presetDay || (selectedDay === 'All' ? todayDay : selectedDay),
      startTime: '09:00',
      endTime: '10:30',
      room: '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (session: ClassSession) => {
    setEditing(session);
    setForm({
      courseId: session.courseId,
      teacher: session.teacher,
      day: session.day,
      startTime: session.startTime,
      endTime: session.endTime,
      room: session.room,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleCourseChange = (courseId: string) => {
    const matched = courseById.get(courseId);
    setForm((prev) => ({
      ...prev,
      courseId,
      teacher: matched?.teacher || prev.teacher,
    }));
    setErrors((prev) => ({ ...prev, courseId: '', teacher: '' }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateClassSession(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    if (editing) {
      onUpdateClass({
        ...editing,
        courseId: form.courseId,
        teacher: form.teacher.trim(),
        day: form.day as DayOfWeek,
        startTime: form.startTime,
        endTime: form.endTime,
        room: form.room.trim(),
      });
    } else {
      onAddClass({
        id: generateId('cls'),
        courseId: form.courseId,
        teacher: form.teacher.trim(),
        day: form.day as DayOfWeek,
        startTime: form.startTime,
        endTime: form.endTime,
        room: form.room.trim(),
      });
    }
    setModalOpen(false);
  };

  const daysToShow =
    selectedDay === 'All' ? DAYS_OF_WEEK : [selectedDay];

  const sortedAll = sortClassesByTime(data.classes);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Weekly Timetable
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {data.classes.length} scheduled {data.classes.length === 1 ? 'class' : 'classes'} · Today is {todayDay}
          </p>
        </div>
        <button
          type="button"
          onClick={() => openAdd()}
          disabled={data.courses.length === 0}
          className="min-h-[42px] px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Class</span>
        </button>
      </div>

      {/* Day Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter timetable by day"
        className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl overflow-x-auto"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedDay === 'All'}
          onClick={() => setSelectedDay('All')}
          className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            selectedDay === 'All'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          All Days
        </button>
        {DAYS_OF_WEEK.map((day) => {
          const isToday = day === todayDay;
          return (
            <button
              key={day}
              type="button"
              role="tab"
              aria-selected={selectedDay === day}
              onClick={() => setSelectedDay(day)}
              className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                selectedDay === day
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {day.slice(0, 3)}
              {isToday ? ' (Today)' : ''}
            </button>
          );
        })}
      </div>

      {data.courses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-12 text-center">
          <CalendarDays className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Add a course first
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            You need at least one course before scheduling weekly classes.
          </p>
        </div>
      ) : data.classes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-12 text-center">
          <CalendarDays className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Your timetable is empty
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Add your weekly lectures and labs so today’s schedule appears right on the dashboard.
          </p>
          <button
            type="button"
            onClick={() => openAdd()}
            className="mt-5 min-h-[42px] px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add First Class</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {daysToShow.map((day) => {
            const items = sortedAll.filter((c) => c.day === day);
            if (selectedDay === 'All' && items.length === 0) return null;
            const isToday = day === todayDay;

            return (
              <section
                key={day}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                  <div className="flex items-baseline gap-2">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {day}
                    </h2>
                    {isToday && (
                      <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                        Today
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => openAdd(day)}
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                  >
                    Add slot
                  </button>
                </div>

                {items.length === 0 ? (
                  <div className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    No classes scheduled for {day}.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {items.map((cls) => {
                      const course = courseById.get(cls.courseId);
                      return (
                        <div
                          key={cls.id}
                          className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-start sm:items-center gap-4 min-w-0">
                            <div className="font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 sm:w-36 shrink-0">
                              <span className="font-medium">{formatTime12h(cls.startTime)}</span>
                              <span className="text-slate-400 dark:text-slate-500"> – </span>
                              <span>{formatTime12h(cls.endTime)}</span>
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                                {course?.name || 'Course'}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {course?.code || 'COURSE'} · {cls.teacher || course?.teacher} · {cls.room}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                            <button
                              type="button"
                              onClick={() => openEdit(cls)}
                              aria-label={`Edit ${course?.name || 'class'} on ${cls.day}`}
                              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(cls)}
                              aria-label={`Delete ${course?.name || 'class'} on ${cls.day}`}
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
              </section>
            );
          })}
        </div>
      )}

      {/* Add / Edit Class Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit Class' : 'Add Class'}
        description="Schedule a lecture, tutorial, or lab session."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="cls-course" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Course
            </label>
            <select
              id="cls-course"
              value={form.courseId}
              onChange={(e) => handleCourseChange(e.target.value)}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cls-day" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Day
              </label>
              <select
                id="cls-day"
                value={form.day}
                onChange={(e) => setForm({ ...form, day: e.target.value as DayOfWeek })}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              {errors.day && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.day}</p>}
            </div>

            <div>
              <label htmlFor="cls-room" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Room / Location
              </label>
              <input
                id="cls-room"
                type="text"
                value={form.room}
                onChange={(e) => {
                  setForm({ ...form, room: e.target.value });
                  setErrors({ ...errors, room: '' });
                }}
                placeholder="e.g. Room 204 or Lab 1"
                className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
              {errors.room && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.room}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="cls-start" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Start Time
              </label>
              <input
                id="cls-start"
                type="time"
                value={form.startTime}
                onChange={(e) => {
                  setForm({ ...form, startTime: e.target.value });
                  setErrors({ ...errors, startTime: '', endTime: '' });
                }}
                className="w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
              {errors.startTime && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.startTime}</p>}
            </div>

            <div>
              <label htmlFor="cls-end" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                End Time
              </label>
              <input
                id="cls-end"
                type="time"
                value={form.endTime}
                onChange={(e) => {
                  setForm({ ...form, endTime: e.target.value });
                  setErrors({ ...errors, endTime: '' });
                }}
                className="w-full min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
              {errors.endTime && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.endTime}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="cls-teacher" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Teacher
            </label>
            <input
              id="cls-teacher"
              type="text"
              value={form.teacher}
              onChange={(e) => {
                setForm({ ...form, teacher: e.target.value });
                setErrors({ ...errors, teacher: '' });
              }}
              placeholder="Instructor name"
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
              {editing ? 'Save Changes' : 'Add Class'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Class"
        message={
          deleteTarget
            ? `Remove this ${deleteTarget.day} class (${formatTime12h(deleteTarget.startTime)} – ${formatTime12h(deleteTarget.endTime)}) from your timetable?`
            : ''
        }
        confirmLabel="Remove Class"
        onConfirm={() => {
          if (deleteTarget) onDeleteClass(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
