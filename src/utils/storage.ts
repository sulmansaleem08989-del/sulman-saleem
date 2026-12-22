import type { StudyData, ThemeMode } from '../types/study';
import { createSeedData } from '../data/seedData';
import { validateBackupData } from './studyLogic';

const STORAGE_KEY = 'studydesk_data_v1';
const THEME_KEY = 'studydesk_theme';

export function loadStudyData(): StudyData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData();
      saveStudyData(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    const validated = validateBackupData(parsed);
    if (validated.data) {
      return validated.data;
    }
  } catch {
    // Fall back to seed data if storage is unavailable or corrupted
  }
  const seed = createSeedData();
  saveStudyData(seed);
  return seed;
}

export function saveStudyData(data: StudyData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function loadThemeMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // ignore
  }
  return 'light';
}

export function saveThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    // ignore
  }
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', mode === 'dark');
  }
}
