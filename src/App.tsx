import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Check,
  ClipboardList,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Moon,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import type {
  AiMode,
  Assignment,
  ClassSession,
  Course,
  NavSection,
  PdfExportPayload,
  StudentProfile,
  StudyData,
  StudyNote,
  ThemeMode,
} from './types/study';
import { loadStudyData, loadThemeMode, saveStudyData, saveThemeMode } from './utils/storage';
import { createSeedData } from './data/seedData';
import { formatDisplayDate, generateId, toLocalISODate } from './utils/studyLogic';
import { DashboardView } from './components/DashboardView';
import { CoursesView } from './components/CoursesView';
import { TimetableView } from './components/TimetableView';
import { AssignmentsView } from './components/AssignmentsView';
import { NotesView } from './components/NotesView';
import { AiHelperView } from './components/AiHelperView';
import { SettingsView } from './components/SettingsView';
import { PdfPreviewModal } from './components/PdfPreviewModal';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'courses', label: 'Courses', shortLabel: 'Courses', icon: BookOpen },
  { id: 'timetable', label: 'Timetable', shortLabel: 'Schedule', icon: CalendarDays },
  { id: 'assignments', label: 'Assignments', shortLabel: 'Tasks', icon: ClipboardList },
  { id: 'notes', label: 'Notes', shortLabel: 'Notes', icon: FileText },
  { id: 'ai', label: 'AI Helper', shortLabel: 'AI', icon: Sparkles },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

const MOBILE_PRIMARY_TABS: NavSection[] = ['dashboard', 'courses', 'assignments', 'notes'];

export default function App() {
  const [data, setData] = useState<StudyData>(() => loadStudyData());
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [aiPrefillNoteId, setAiPrefillNoteId] = useState<string | null>(null);
  const [aiPrefillMode, setAiPrefillMode] = useState<AiMode | undefined>(undefined);
  const [pdfPayload, setPdfPayload] = useState<PdfExportPayload | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveStudyData(data);
  }, [data]);

  useEffect(() => {
    saveThemeMode(theme);
  }, [theme]);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  }, []);

  const handleNavigate = (section: NavSection) => {
    setActiveNav(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  // Courses CRUD
  const handleAddCourse = (course: Course) => {
    setData((prev) => ({ ...prev, courses: [...prev.courses, course] }));
    notify(`Added course ${course.code}.`);
  };

  const handleUpdateCourse = (updated: Course) => {
    setData((prev) => ({
      ...prev,
      courses: prev.courses.map((c) => (c.id === updated.id ? updated : c)),
    }));
    notify(`Updated course ${updated.code}.`);
  };

  const handleDeleteCourse = (courseId: string) => {
    setData((prev) => ({
      ...prev,
      courses: prev.courses.filter((c) => c.id !== courseId),
      classes: prev.classes.filter((c) => c.courseId !== courseId),
      assignments: prev.assignments.filter((a) => a.courseId !== courseId),
      notes: prev.notes.filter((n) => n.courseId !== courseId),
    }));
    notify('Course deleted.');
  };

  // Timetable CRUD
  const handleAddClass = (session: ClassSession) => {
    setData((prev) => ({ ...prev, classes: [...prev.classes, session] }));
    notify('Class added to timetable.');
  };

  const handleUpdateClass = (updated: ClassSession) => {
    setData((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => (c.id === updated.id ? updated : c)),
    }));
    notify('Class updated.');
  };

  const handleDeleteClass = (classId: string) => {
    setData((prev) => ({
      ...prev,
      classes: prev.classes.filter((c) => c.id !== classId),
    }));
    notify('Class removed.');
  };

  // Assignments CRUD
  const handleAddAssignment = (assignment: Assignment) => {
    setData((prev) => ({ ...prev, assignments: [...prev.assignments, assignment] }));
    notify('Assignment added.');
  };

  const handleUpdateAssignment = (updated: Assignment) => {
    setData((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => (a.id === updated.id ? updated : a)),
    }));
    notify('Assignment updated.');
  };

  const handleToggleAssignment = (id: string) => {
    setData((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.id === id ? { ...a, status: a.status === 'done' ? 'pending' : 'done' } : a
      ),
    }));
  };

  const handleDeleteAssignment = (id: string) => {
    setData((prev) => ({
      ...prev,
      assignments: prev.assignments.filter((a) => a.id !== id),
    }));
    notify('Assignment deleted.');
  };

  // Notes CRUD
  const handleAddNote = (note: StudyNote) => {
    setData((prev) => ({ ...prev, notes: [note, ...prev.notes] }));
    notify('Note saved.');
  };

  const handleUpdateNote = (updated: StudyNote) => {
    setData((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === updated.id ? updated : n)),
    }));
    notify('Note updated.');
  };

  const handleDeleteNote = (id: string) => {
    setData((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
    notify('Note deleted.');
  };

  // PDF Exports
  const handleExportSingleNotePdf = (note: StudyNote) => {
    const course = data.courses.find((c) => c.id === note.courseId);
    setPdfPayload({
      title: note.title,
      courseName: course?.name || 'Course',
      courseCode: course?.code || 'COURSE',
      teacher: course?.teacher || 'Instructor',
      dateLabel: formatDisplayDate(toLocalISODate()),
      notes: [
        {
          title: note.title,
          topic: note.topic,
          content: note.content,
          updatedAt: note.updatedAt,
        },
      ],
    });
  };

  const handleExportCourseNotesPdf = (course: Course) => {
    const courseNotes = data.notes
      .filter((n) => n.courseId === course.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    if (courseNotes.length === 0) {
      notify('No notes found for this course yet.');
      return;
    }
    setPdfPayload({
      title: `${course.name} — Complete Notes`,
      courseName: course.name,
      courseCode: course.code,
      teacher: course.teacher,
      dateLabel: formatDisplayDate(toLocalISODate()),
      notes: courseNotes.map((n) => ({
        title: n.title,
        topic: n.topic,
        content: n.content,
        updatedAt: n.updatedAt,
      })),
    });
  };

  // Profile & Backup
  const handleSaveProfile = (profile: StudentProfile) => {
    setData((prev) => ({ ...prev, profile }));
  };

  const handleImportData = (nextData: StudyData) => {
    setData(nextData);
    setSelectedNoteId(nextData.notes[0]?.id || null);
  };

  const handleResetDemoData = () => {
    const seed = createSeedData();
    setData(seed);
    setSelectedNoteId(seed.notes[0]?.id || null);
    notify('Sample data restored.');
  };

  const handleClearAllData = () => {
    setData((prev) => ({
      ...prev,
      courses: [],
      classes: [],
      assignments: [],
      notes: [],
    }));
    setSelectedNoteId(null);
    notify('All courses, classes, tasks, and notes cleared.');
  };

  const handleSendNoteToAi = (note: StudyNote, mode: 'summarize' | 'mcqs') => {
    setAiPrefillNoteId(note.id);
    setAiPrefillMode(mode);
    handleNavigate('ai');
  };

  const handleSaveAiAsNote = (payload: {
    title: string;
    topic: string;
    courseId: string;
    content: string;
  }) => {
    const nowISO = new Date().toISOString();
    const created: StudyNote = {
      id: generateId('note'),
      courseId: payload.courseId,
      topic: payload.topic,
      title: payload.title,
      content: payload.content,
      createdAt: nowISO,
      updatedAt: nowISO,
    };
    handleAddNote(created);
    setSelectedNoteId(created.id);
    handleNavigate('notes');
  };

  const activeItem = NAV_ITEMS.find((i) => i.id === activeNav);

  return (
    <div id="app-shell" className="min-h-screen bg-slate-50 dark:bg-[#0b1120] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-30">
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
          <GraduationCap className="w-6 h-6 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
            StudyDesk
          </span>
        </div>

        <nav aria-label="Primary Navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full min-h-[42px] px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <button
            type="button"
            onClick={() => handleNavigate('settings')}
            className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
          >
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {data.profile.name || 'Student'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {[data.profile.program, data.profile.semester].filter(Boolean).join(' · ') || 'Update profile'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-2 transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span>Dark Mode</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Top Bar (56px height) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <GraduationCap className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 truncate">
              {activeItem?.label || 'StudyDesk'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-8 pb-24 lg:pb-12">
          {activeNav === 'dashboard' && (
            <DashboardView
              data={data}
              profile={data.profile}
              onNavigate={handleNavigate}
              onToggleAssignment={handleToggleAssignment}
              onOpenNote={(note) => {
                setSelectedNoteId(note.id);
                handleNavigate('notes');
              }}
              onExportNotePdf={handleExportSingleNotePdf}
            />
          )}

          {activeNav === 'courses' && (
            <CoursesView
              data={data}
              onAddCourse={handleAddCourse}
              onUpdateCourse={handleUpdateCourse}
              onDeleteCourse={handleDeleteCourse}
              onExportCourseNotesPdf={handleExportCourseNotesPdf}
            />
          )}

          {activeNav === 'timetable' && (
            <TimetableView
              data={data}
              onAddClass={handleAddClass}
              onUpdateClass={handleUpdateClass}
              onDeleteClass={handleDeleteClass}
            />
          )}

          {activeNav === 'assignments' && (
            <AssignmentsView
              data={data}
              onAddAssignment={handleAddAssignment}
              onUpdateAssignment={handleUpdateAssignment}
              onToggleAssignment={handleToggleAssignment}
              onDeleteAssignment={handleDeleteAssignment}
            />
          )}

          {activeNav === 'notes' && (
            <NotesView
              data={data}
              selectedNoteId={selectedNoteId}
              onSelectNote={setSelectedNoteId}
              onAddNote={handleAddNote}
              onUpdateNote={handleUpdateNote}
              onDeleteNote={handleDeleteNote}
              onExportNotePdf={handleExportSingleNotePdf}
              onExportCourseNotesPdf={handleExportCourseNotesPdf}
              onSendToAi={handleSendNoteToAi}
            />
          )}

          {activeNav === 'ai' && (
            <AiHelperView
              data={data}
              initialNoteId={aiPrefillNoteId}
              initialMode={aiPrefillMode}
              onConsumeInitial={() => {
                setAiPrefillNoteId(null);
                setAiPrefillMode(undefined);
              }}
              onSaveAsNote={handleSaveAiAsNote}
            />
          )}

          {activeNav === 'settings' && (
            <SettingsView
              data={data}
              theme={theme}
              onToggleTheme={setTheme}
              onSaveProfile={handleSaveProfile}
              onImportData={handleImportData}
              onResetDemoData={handleResetDemoData}
              onClearAllData={handleClearAllData}
              onNotify={notify}
            />
          )}
        </main>

        {/* Mobile Bottom Nav (64px height -> combined with 56px top bar = 120px <= 15% of 844px) */}
        <nav
          aria-label="Mobile Navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
        >
          <div className="grid grid-cols-5 h-16 items-center">
            {MOBILE_PRIMARY_TABS.map((id) => {
              const item = NAV_ITEMS.find((n) => n.id === id)!;
              const Icon = item.icon;
              const active = activeNav === id && !mobileMenuOpen;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavigate(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
                    active
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[11px] font-medium leading-none">{item.shortLabel}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open more menu"
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
                ['timetable', 'ai', 'settings'].includes(activeNav) || mobileMenuOpen
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Menu className="w-5 h-5" />
              <span className="text-[11px] font-medium leading-none">More</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Mobile More Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-slate-950/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="More navigation options"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="w-full bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 rounded-t-2xl p-4 pb-safe space-y-1">
            <div className="flex items-center justify-between px-2 pb-2 mb-1 border-b border-slate-200 dark:border-slate-800">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {data.profile.name || 'Student'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {[data.profile.program, data.profile.semester].filter(Boolean).join(' · ')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {(['timetable', 'ai', 'settings'] as NavSection[]).map((id) => {
              const item = NAV_ITEMS.find((n) => n.id === id)!;
              const Icon = item.icon;
              const active = activeNav === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavigate(id)}
                  className={`w-full min-h-[48px] px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors ${
                    active
                      ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PDF Preview Modal */}
      <PdfPreviewModal
        open={Boolean(pdfPayload)}
        payload={pdfPayload}
        profile={data.profile}
        onClose={() => setPdfPayload(null)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-40 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs sm:text-sm font-medium shadow-lg inline-flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
