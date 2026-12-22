import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Plus,
} from 'lucide-react';
import type { Assignment, Course, NavSection, StudentProfile, StudyData, StudyNote } from '../types/study';
import {
  computeDashboardStats,
  formatDisplayDate,
  formatRelativeDueLabel,
  formatTime12h,
  getTodayDayName,
  hasUrduScript,
  isOverdue,
  toLocalISODate,
} from '../utils/studyLogic';

interface DashboardViewProps {
  data: StudyData;
  profile: StudentProfile;
  onNavigate: (section: NavSection) => void;
  onToggleAssignment: (id: string) => void;
  onOpenNote: (note: StudyNote) => void;
  onExportNotePdf: (note: StudyNote) => void;
}

export function DashboardView({
  data,
  profile,
  onNavigate,
  onToggleAssignment,
  onOpenNote,
  onExportNotePdf,
}: DashboardViewProps) {
  const now = new Date();
  const todayISO = toLocalISODate(now);
  const todayDay = getTodayDayName(now);
  const stats = computeDashboardStats(data, now);

  const courseById = new Map<string, Course>(data.courses.map((c) => [c.id, c]));
  const recentNotes = [...data.notes]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3);

  const formattedToday = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-8">
      {/* Greeting Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {formattedToday}
            {profile.institute ? ` · ${profile.institute}` : ''}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 mt-1 text-balance">
            Welcome back, {profile.name || 'Student'}
          </h1>
          {(profile.program || profile.semester) && (
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {[profile.program, profile.semester].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onNavigate('notes')}
          className="min-h-[42px] px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Note</span>
        </button>
      </section>

      {/* Summary Metrics Strip */}
      <section
        aria-label="Academic Summary"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        <button
          type="button"
          onClick={() => onNavigate('courses')}
          className="text-left p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
        >
          <div className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            Total Courses
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
            {stats.totalCourses}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.totalCredits} credit hours
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('timetable')}
          className="text-left p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
        >
          <div className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            Today’s Classes
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
            {stats.todayClassCount}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {todayDay}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('assignments')}
          className="text-left p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
        >
          <div className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            Pending Tasks
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
            {stats.pendingAssignmentsCount}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {stats.overdueCount > 0 ? (
              <span className="text-red-600 dark:text-red-400 font-medium tabular-nums">
                {stats.overdueCount} overdue
              </span>
            ) : (
              'All on schedule'
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('assignments')}
          className="text-left p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
        >
          <div className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            Upcoming Deadlines
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
            {stats.upcomingDeadlines.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Overdue &amp; next 14 days
          </div>
        </button>
      </section>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Today's Classes */}
        <section className="lg:col-span-5 flex flex-col rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Today’s Classes
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('timetable')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>Full timetable</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {stats.todayClasses.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-10">
              <Clock className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No classes scheduled for {todayDay}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                Use this free time to review notes or add a class session in the timetable.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('timetable')}
                className="mt-4 min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Manage Timetable
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800 flex-1">
              {stats.todayClasses.map((cls) => {
                const course = courseById.get(cls.courseId);
                return (
                  <li key={cls.id} className="px-5 py-4 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {course?.name || 'Course'}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {course?.code || 'COURSE'} · {cls.teacher || course?.teacher || 'Instructor'} · {cls.room}
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                      <div>{formatTime12h(cls.startTime)}</div>
                      <div className="text-slate-400 dark:text-slate-500 mt-0.5">
                        {formatTime12h(cls.endTime)}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Upcoming Deadlines */}
        <section className="lg:col-span-7 flex flex-col rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Upcoming Deadlines
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('assignments')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>All assignments</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {stats.upcomingDeadlines.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-10">
              <CheckCircle2 className="w-8 h-8 text-emerald-500/70 mb-3" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                You are all caught up
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                No overdue or upcoming assignments in the next 14 days.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('assignments')}
                className="mt-4 min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Add Assignment
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800 flex-1">
              {stats.upcomingDeadlines.map((asg: Assignment) => {
                const course = courseById.get(asg.courseId);
                const overdue = isOverdue(asg, todayISO);
                const rel = formatRelativeDueLabel(asg.dueDate, asg.status, todayISO);
                const priorityLabel =
                  asg.priority === 'high'
                    ? 'High priority'
                    : asg.priority === 'medium'
                    ? 'Medium priority'
                    : 'Low priority';
                return (
                  <li
                    key={asg.id}
                    className={`px-5 py-3.5 flex items-start gap-3 transition-colors ${
                      overdue
                        ? 'bg-red-50/60 dark:bg-red-950/25'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleAssignment(asg.id)}
                      aria-label={`Mark "${asg.title}" as completed`}
                      className="min-h-[36px] min-w-[36px] -ml-1.5 -mt-0.5 flex items-center justify-center rounded-lg text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors shrink-0"
                    >
                      {asg.status === 'done' ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span
                          className={`text-sm font-medium text-slate-900 dark:text-slate-100 ${
                            hasUrduScript(asg.title) ? 'font-urdu-compact' : ''
                          }`}
                        >
                          {asg.title}
                        </span>
                        <span
                          className={`text-xs font-medium tabular-nums shrink-0 ${
                            overdue
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {rel}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {course?.code || 'COURSE'} · {formatDisplayDate(asg.dueDate)} · {priorityLabel}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Recent Notes */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Recent Notes
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('notes')}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>Open notebook</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentNotes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-8 text-center">
            <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2.5" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No study notes yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Write notes in English or Urdu with headings and bullet points, then export clean PDFs.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recentNotes.map((note) => {
              const course = courseById.get(note.courseId);
              const urduTitle = hasUrduScript(note.title);
              return (
                <div
                  key={note.id}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {course?.code || 'COURSE'} · {note.topic}
                    </div>
                    <h3
                      dir={urduTitle ? 'rtl' : 'ltr'}
                      className={`mt-2 text-base font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 ${
                        urduTitle ? 'font-urdu text-right' : ''
                      }`}
                    >
                      {note.title}
                    </h3>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <button
                      type="button"
                      onClick={() => onOpenNote(note)}
                      className="font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                    >
                      Open note
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportNotePdf(note)}
                      className="font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                    >
                      Export PDF
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
