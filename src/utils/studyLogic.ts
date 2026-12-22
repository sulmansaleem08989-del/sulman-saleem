import type {
  Assignment,
  ClassSession,
  Course,
  DayOfWeek,
  Priority,
  StudentProfile,
  StudyData,
  StudyNote,
} from '../types/study';

export const DAYS_OF_WEEK: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const JS_DAY_TO_NAME: DayOfWeek[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function toLocalISODate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftISODate(baseDate: Date, offsetDays: number): string {
  const copy = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  copy.setDate(copy.getDate() + offsetDays);
  return toLocalISODate(copy);
}

export function parseLocalDate(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(year, month, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month || dt.getDate() !== day) {
    return null;
  }
  return dt;
}

export function getTodayDayName(date: Date = new Date()): DayOfWeek {
  return JS_DAY_TO_NAME[date.getDay()];
}

export function isOverdue(assignment: Pick<Assignment, 'dueDate' | 'status'>, todayISO: string = toLocalISODate()): boolean {
  if (assignment.status === 'done') return false;
  if (!parseLocalDate(assignment.dueDate)) return false;
  return assignment.dueDate < todayISO;
}

export function daysUntil(isoDate: string, todayISO: string = toLocalISODate()): number | null {
  const target = parseLocalDate(isoDate);
  const today = parseLocalDate(todayISO);
  if (!target || !today) return null;
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / 86400000);
}

export function isDueSoon(
  assignment: Pick<Assignment, 'dueDate' | 'status'>,
  todayISO: string = toLocalISODate(),
  windowDays = 7
): boolean {
  if (assignment.status === 'done') return false;
  const delta = daysUntil(assignment.dueDate, todayISO);
  if (delta === null) return false;
  return delta >= 0 && delta <= windowDays;
}

export function formatDisplayDate(isoDate: string): string {
  const dt = parseLocalDate(isoDate);
  if (!dt) return isoDate;
  return dt.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRelativeDueLabel(isoDate: string, status: Assignment['status'], todayISO: string = toLocalISODate()): string {
  if (status === 'done') return 'Completed';
  const delta = daysUntil(isoDate, todayISO);
  if (delta === null) return isoDate;
  if (delta < 0) return delta === -1 ? '1 day overdue' : `${Math.abs(delta)} days overdue`;
  if (delta === 0) return 'Due today';
  if (delta === 1) return 'Due tomorrow';
  return `Due in ${delta} days`;
}

export function formatTime12h(hhmm: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return hhmm;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

const URDU_ARABIC_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const LATIN_REGEX = /[A-Za-z]/;

export function hasUrduScript(text: string): boolean {
  return URDU_ARABIC_REGEX.test(text);
}

export function detectTextDirection(text: string): 'rtl' | 'ltr' {
  const trimmed = text.trim();
  if (!trimmed) return 'ltr';
  let urduCount = 0;
  let latinCount = 0;
  for (const ch of trimmed) {
    if (URDU_ARABIC_REGEX.test(ch)) urduCount++;
    else if (LATIN_REGEX.test(ch)) latinCount++;
  }
  if (urduCount === 0) return 'ltr';
  // If Urdu characters are present and >= half of Latin letters (or dominant), align RTL
  if (latinCount === 0 || urduCount >= latinCount) return 'rtl';
  // If the first strong letter is Urdu, prefer RTL
  for (const ch of trimmed) {
    if (URDU_ARABIC_REGEX.test(ch)) return 'rtl';
    if (LATIN_REGEX.test(ch)) return 'ltr';
  }
  return 'ltr';
}

export type NoteBlock =
  | { type: 'h1' | 'h2' | 'h3'; text: string; dir: 'rtl' | 'ltr'; isUrdu: boolean }
  | { type: 'ul'; items: Array<{ text: string; dir: 'rtl' | 'ltr'; isUrdu: boolean }> }
  | { type: 'ol'; items: Array<{ text: string; dir: 'rtl' | 'ltr'; isUrdu: boolean }> }
  | { type: 'p'; text: string; dir: 'rtl' | 'ltr'; isUrdu: boolean };

export function parseNoteBlocks(content: string): NoteBlock[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: NoteBlock[] = [];
  let currentUl: Array<{ text: string; dir: 'rtl' | 'ltr'; isUrdu: boolean }> | null = null;
  let currentOl: Array<{ text: string; dir: 'rtl' | 'ltr'; isUrdu: boolean }> | null = null;

  const flushLists = () => {
    if (currentUl && currentUl.length > 0) {
      blocks.push({ type: 'ul', items: currentUl });
      currentUl = null;
    }
    if (currentOl && currentOl.length > 0) {
      blocks.push({ type: 'ol', items: currentOl });
      currentOl = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushLists();
      continue;
    }

    if (line.startsWith('### ')) {
      flushLists();
      const text = line.slice(4).trim();
      blocks.push({ type: 'h3', text, dir: detectTextDirection(text), isUrdu: hasUrduScript(text) });
      continue;
    }
    if (line.startsWith('## ')) {
      flushLists();
      const text = line.slice(3).trim();
      blocks.push({ type: 'h2', text, dir: detectTextDirection(text), isUrdu: hasUrduScript(text) });
      continue;
    }
    if (line.startsWith('# ')) {
      flushLists();
      const text = line.slice(2).trim();
      blocks.push({ type: 'h1', text, dir: detectTextDirection(text), isUrdu: hasUrduScript(text) });
      continue;
    }

    const bulletMatch = /^[-*•]\s+(.*)$/.exec(line);
    if (bulletMatch) {
      if (currentOl) {
        blocks.push({ type: 'ol', items: currentOl });
        currentOl = null;
      }
      if (!currentUl) currentUl = [];
      const text = bulletMatch[1].trim();
      currentUl.push({ text, dir: detectTextDirection(text), isUrdu: hasUrduScript(text) });
      continue;
    }

    const orderedMatch = /^\d+[.)]\s+(.*)$/.exec(line);
    if (orderedMatch) {
      if (currentUl) {
        blocks.push({ type: 'ul', items: currentUl });
        currentUl = null;
      }
      if (!currentOl) currentOl = [];
      const text = orderedMatch[1].trim();
      currentOl.push({ text, dir: detectTextDirection(text), isUrdu: hasUrduScript(text) });
      continue;
    }

    flushLists();
    blocks.push({ type: 'p', text: line, dir: detectTextDirection(line), isUrdu: hasUrduScript(line) });
  }

  flushLists();
  return blocks;
}

const PRIORITY_WEIGHT: Record<Priority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function sortAssignments(assignments: Assignment[], todayISO: string = toLocalISODate()): Assignment[] {
  return [...assignments].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
    const aOver = isOverdue(a, todayISO);
    const bOver = isOverdue(b, todayISO);
    if (aOver !== bOver) return aOver ? -1 : 1;
    if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    return PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
  });
}

export function sortClassesByTime(classes: ClassSession[]): ClassSession[] {
  return [...classes].sort((a, b) => {
    const dayDiff = DAYS_OF_WEEK.indexOf(a.day) - DAYS_OF_WEEK.indexOf(b.day);
    if (dayDiff !== 0) return dayDiff;
    return a.startTime.localeCompare(b.startTime);
  });
}

export interface DashboardStats {
  totalCourses: number;
  todayClasses: ClassSession[];
  todayClassCount: number;
  pendingAssignmentsCount: number;
  overdueCount: number;
  upcomingDeadlines: Assignment[];
  totalCredits: number;
  totalNotes: number;
}

export function computeDashboardStats(data: StudyData, now: Date = new Date()): DashboardStats {
  const todayISO = toLocalISODate(now);
  const todayDay = getTodayDayName(now);

  const todayClasses = data.classes
    .filter((c) => c.day === todayDay)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const pendingAssignments = data.assignments.filter((a) => a.status === 'pending');
  const overdueCount = pendingAssignments.filter((a) => isOverdue(a, todayISO)).length;

  const upcomingDeadlines = sortAssignments(pendingAssignments, todayISO).filter(
    (a) => isOverdue(a, todayISO) || isDueSoon(a, todayISO, 14)
  );

  const totalCredits = data.courses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);

  return {
    totalCourses: data.courses.length,
    todayClasses,
    todayClassCount: todayClasses.length,
    pendingAssignmentsCount: pendingAssignments.length,
    overdueCount,
    upcomingDeadlines: upcomingDeadlines.slice(0, 6),
    totalCredits,
    totalNotes: data.notes.length,
  };
}

export type ValidationErrors = Record<string, string>;

export function validateProfile(profile: StudentProfile): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!profile.name.trim()) errors.name = 'Student name is required.';
  if (!profile.institute.trim()) errors.institute = 'Institute name is required.';
  if (!profile.program.trim()) errors.program = 'Program is required.';
  if (!profile.semester.trim()) errors.semester = 'Semester is required.';
  return errors;
}

export function validateCourse(course: {
  name: string;
  code: string;
  teacher: string;
  credits: number | string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!course.name.trim()) errors.name = 'Course name is required.';
  if (!course.code.trim()) errors.code = 'Course code is required.';
  if (!course.teacher.trim()) errors.teacher = 'Teacher name is required.';
  const creditNum = Number(course.credits);
  if (!Number.isFinite(creditNum) || creditNum < 0.5 || creditNum > 12) {
    errors.credits = 'Credit hours must be between 0.5 and 12.';
  }
  return errors;
}

export function validateClassSession(session: {
  courseId: string;
  teacher: string;
  day: string;
  startTime: string;
  endTime: string;
  room: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!session.courseId.trim()) errors.courseId = 'Please select a course.';
  if (!session.teacher.trim()) errors.teacher = 'Teacher name is required.';
  if (!DAYS_OF_WEEK.includes(session.day as DayOfWeek)) errors.day = 'Please choose a valid day.';
  if (!/^\d{2}:\d{2}$/.test(session.startTime)) errors.startTime = 'Start time is required.';
  if (!/^\d{2}:\d{2}$/.test(session.endTime)) errors.endTime = 'End time is required.';
  if (
    /^\d{2}:\d{2}$/.test(session.startTime) &&
    /^\d{2}:\d{2}$/.test(session.endTime) &&
    session.endTime <= session.startTime
  ) {
    errors.endTime = 'End time must be after start time.';
  }
  if (!session.room.trim()) errors.room = 'Room or link is required.';
  return errors;
}

export function validateAssignment(assignment: {
  title: string;
  courseId: string;
  dueDate: string;
  priority: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!assignment.title.trim()) errors.title = 'Assignment title is required.';
  if (!assignment.courseId.trim()) errors.courseId = 'Please select a course.';
  if (!parseLocalDate(assignment.dueDate)) errors.dueDate = 'Please enter a valid due date.';
  if (!['high', 'medium', 'low'].includes(assignment.priority)) {
    errors.priority = 'Please choose a valid priority.';
  }
  return errors;
}

export function validateNote(note: {
  title: string;
  courseId: string;
  topic: string;
  content: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!note.title.trim()) errors.title = 'Note title is required.';
  if (!note.courseId.trim()) errors.courseId = 'Please select a course.';
  if (!note.topic.trim()) errors.topic = 'Topic is required.';
  if (!note.content.trim()) errors.content = 'Note content cannot be empty.';
  return errors;
}

export function validateBackupData(raw: unknown): { data: StudyData | null; error: string | null } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { data: null, error: 'Backup file must contain a valid JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (!obj.profile || typeof obj.profile !== 'object') {
    return { data: null, error: 'Backup file is missing student profile information.' };
  }
  if (
    !Array.isArray(obj.courses) ||
    !Array.isArray(obj.classes) ||
    !Array.isArray(obj.assignments) ||
    !Array.isArray(obj.notes)
  ) {
    return {
      data: null,
      error: 'Backup file must include courses, classes, assignments, and notes arrays.',
    };
  }

  const p = obj.profile as Record<string, unknown>;
  const profile: StudentProfile = {
    name: typeof p.name === 'string' ? p.name.trim() : '',
    institute: typeof p.institute === 'string' ? p.institute.trim() : '',
    program: typeof p.program === 'string' ? p.program.trim() : '',
    semester: typeof p.semester === 'string' ? p.semester.trim() : '',
  };

  if (!profile.name) {
    return { data: null, error: 'Backup profile is missing the student name.' };
  }

  const courses: Course[] = obj.courses
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((c) => ({
      id: typeof c.id === 'string' && c.id.trim() ? c.id.trim() : generateId('crs'),
      name: typeof c.name === 'string' ? c.name.trim() : 'Untitled Course',
      code: typeof c.code === 'string' ? c.code.trim() : 'COURSE',
      teacher: typeof c.teacher === 'string' ? c.teacher.trim() : 'Instructor',
      credits: Number.isFinite(Number(c.credits)) ? Math.max(0.5, Number(c.credits)) : 3,
      createdAt: typeof c.createdAt === 'string' ? c.createdAt : new Date().toISOString(),
    }));

  const validCourseIds = new Set(courses.map((c) => c.id));

  const classes: ClassSession[] = obj.classes
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .filter((c) => typeof c.courseId === 'string' && validCourseIds.has(c.courseId))
    .map((c) => ({
      id: typeof c.id === 'string' && c.id.trim() ? c.id.trim() : generateId('cls'),
      courseId: String(c.courseId),
      teacher: typeof c.teacher === 'string' ? c.teacher.trim() : '',
      day: DAYS_OF_WEEK.includes(c.day as DayOfWeek) ? (c.day as DayOfWeek) : 'Monday',
      startTime: typeof c.startTime === 'string' && /^\d{2}:\d{2}$/.test(c.startTime) ? c.startTime : '09:00',
      endTime: typeof c.endTime === 'string' && /^\d{2}:\d{2}$/.test(c.endTime) ? c.endTime : '10:30',
      room: typeof c.room === 'string' ? c.room.trim() : 'TBA',
    }));

  const assignments: Assignment[] = obj.assignments
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .filter((a) => typeof a.courseId === 'string' && validCourseIds.has(a.courseId))
    .map((a) => ({
      id: typeof a.id === 'string' && a.id.trim() ? a.id.trim() : generateId('asg'),
      title: typeof a.title === 'string' ? a.title.trim() : 'Untitled Assignment',
      courseId: String(a.courseId),
      dueDate:
        typeof a.dueDate === 'string' && parseLocalDate(a.dueDate)
          ? a.dueDate
          : toLocalISODate(),
      priority: ['high', 'medium', 'low'].includes(String(a.priority))
        ? (String(a.priority) as Priority)
        : 'medium',
      status: a.status === 'done' ? 'done' : 'pending',
      notes: typeof a.notes === 'string' ? a.notes : '',
    }));

  const notes: StudyNote[] = obj.notes
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .filter((n) => typeof n.courseId === 'string' && validCourseIds.has(n.courseId))
    .map((n) => ({
      id: typeof n.id === 'string' && n.id.trim() ? n.id.trim() : generateId('note'),
      courseId: String(n.courseId),
      topic: typeof n.topic === 'string' ? n.topic.trim() : 'General',
      title: typeof n.title === 'string' ? n.title.trim() : 'Untitled Note',
      content: typeof n.content === 'string' ? n.content : '',
      createdAt: typeof n.createdAt === 'string' ? n.createdAt : new Date().toISOString(),
      updatedAt: typeof n.updatedAt === 'string' ? n.updatedAt : new Date().toISOString(),
    }));

  return {
    data: {
      version: 1,
      profile,
      courses,
      classes,
      assignments,
      notes,
    },
    error: null,
  };
}

export function buildPdfFilename(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-_]+/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60);
  return `${cleaned || 'studydesk-notes'}.pdf`;
}
