export type DayOfWeek =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export type Priority = 'high' | 'medium' | 'low';
export type AssignmentStatus = 'pending' | 'done';
export type ThemeMode = 'light' | 'dark';
export type NavSection =
  | 'dashboard'
  | 'courses'
  | 'timetable'
  | 'assignments'
  | 'notes'
  | 'ai'
  | 'settings';

export type AiMode = 'summarize' | 'explain' | 'mcqs' | 'study-plan';
export type AiLanguage = 'en' | 'ur' | 'bilingual';

export interface StudentProfile {
  name: string;
  institute: string;
  program: string;
  semester: string;
}

export interface Course {
  id: string;
  name: string;
  code: string;
  teacher: string;
  credits: number;
  createdAt: string;
}

export interface ClassSession {
  id: string;
  courseId: string;
  teacher: string;
  day: DayOfWeek;
  startTime: string; // HH:MM (24h)
  endTime: string;   // HH:MM (24h)
  room: string;
}

export interface Assignment {
  id: string;
  title: string;
  courseId: string;
  dueDate: string; // YYYY-MM-DD
  priority: Priority;
  status: AssignmentStatus;
  notes?: string;
}

export interface StudyNote {
  id: string;
  courseId: string;
  topic: string;
  title: string;
  content: string;
  updatedAt: string;
  createdAt: string;
}

export interface StudyData {
  version: number;
  profile: StudentProfile;
  courses: Course[];
  classes: ClassSession[];
  assignments: Assignment[];
  notes: StudyNote[];
}

export interface McqQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface McqQuiz {
  title: string;
  questions: McqQuestion[];
}

export interface PdfExportPayload {
  title: string;
  courseName: string;
  courseCode: string;
  teacher: string;
  dateLabel: string;
  notes: Array<{
    title: string;
    topic: string;
    content: string;
    updatedAt: string;
  }>;
}
