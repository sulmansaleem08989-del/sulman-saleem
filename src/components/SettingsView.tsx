import React, { useRef, useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Trash2, Upload } from 'lucide-react';
import type { StudentProfile, StudyData, ThemeMode } from '../types/study';
import { toLocalISODate, validateBackupData, validateProfile, type ValidationErrors } from '../utils/studyLogic';
import { ConfirmDialog } from './ConfirmDialog';

interface SettingsViewProps {
  data: StudyData;
  theme: ThemeMode;
  onToggleTheme: (next: ThemeMode) => void;
  onSaveProfile: (profile: StudentProfile) => void;
  onImportData: (nextData: StudyData) => void;
  onResetDemoData: () => void;
  onClearAllData: () => void;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  data,
  theme,
  onToggleTheme,
  onSaveProfile,
  onImportData,
  onResetDemoData,
  onClearAllData,
  onNotify,
}: SettingsViewProps) {
  const [profile, setProfile] = useState<StudentProfile>(data.profile);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<StudyData | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateProfile(profile);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    onSaveProfile({
      name: profile.name.trim(),
      institute: profile.institute.trim(),
      program: profile.program.trim(),
      semester: profile.semester.trim(),
    });
    setErrors({});
    onNotify('Student profile saved.');
  };

  const handleExportJson = () => {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studydesk-backup-${toLocalISODate()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('Backup exported as JSON.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setImportError('Backup file is too large (max 5 MB).');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const validated = validateBackupData(parsed);
        if (validated.error || !validated.data) {
          setImportError(validated.error || 'Invalid backup file.');
          return;
        }
        setPendingImport(validated.data);
      } catch {
        setImportError('Could not read JSON. Please select a valid StudyDesk backup file.');
      }
    };
    reader.onerror = () => {
      setImportError('Failed to read the selected file.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Settings &amp; Backup
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage your student profile, display theme, and local JSON backups.
        </p>
      </div>

      {/* Student Profile */}
      <section className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Student Profile
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5">
          Your name appears on the dashboard and in the header of every exported PDF.
        </p>

        <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Student Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={profile.name}
                onChange={(e) => {
                  setProfile({ ...profile, name: e.target.value });
                  setErrors({ ...errors, name: '' });
                }}
                className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
              {errors.name && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="prof-semester" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Semester
              </label>
              <input
                id="prof-semester"
                type="text"
                value={profile.semester}
                onChange={(e) => {
                  setProfile({ ...profile, semester: e.target.value });
                  setErrors({ ...errors, semester: '' });
                }}
                placeholder="e.g. 4th Semester"
                className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
              {errors.semester && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.semester}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-institute" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Institute / University
              </label>
              <input
                id="prof-institute"
                type="text"
                value={profile.institute}
                onChange={(e) => {
                  setProfile({ ...profile, institute: e.target.value });
                  setErrors({ ...errors, institute: '' });
                }}
                className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
              {errors.institute && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.institute}</p>}
            </div>

            <div>
              <label htmlFor="prof-program" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Program / Major
              </label>
              <input
                id="prof-program"
                type="text"
                value={profile.program}
                onChange={(e) => {
                  setProfile({ ...profile, program: e.target.value });
                  setErrors({ ...errors, program: '' });
                }}
                className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
              {errors.program && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.program}</p>}
            </div>
          </div>

          <div className="pt-1 flex justify-end">
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Save Profile
            </button>
          </div>
        </form>
      </section>

      {/* Appearance */}
      <section className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Appearance
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Switch between light mode and dark mode. PDF exports always print cleanly on white paper.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onToggleTheme('light')}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              theme === 'light'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Sun className="w-4 h-4" />
            <span>Light</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleTheme('dark')}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              theme === 'dark'
                ? 'bg-slate-900 text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Moon className="w-4 h-4" />
            <span>Dark</span>
          </button>
        </div>
      </section>

      {/* JSON Backup & Restore */}
      <section className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Data Backup (JSON)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Stored locally in your browser: {data.courses.length} courses · {data.classes.length} classes · {data.assignments.length} assignments · {data.notes.length} notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="min-h-[42px] px-4 py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON Backup</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[42px] px-4 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            <span>Import JSON Backup</span>
          </button>
        </div>

        {importError && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs sm:text-sm text-red-700 dark:text-red-300">
            {importError}
          </div>
        )}
      </section>

      {/* Reset / Clear */}
      <section className="p-5 sm:p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Workspace Data
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Restore sample bilingual data or clear all records to start from a blank slate.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="min-h-[40px] px-4 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restore Sample Data</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="min-h-[40px] px-4 py-2 border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear All Data</span>
          </button>
        </div>
      </section>

      {/* Confirm Import */}
      <ConfirmDialog
        open={Boolean(pendingImport)}
        title="Import Backup Data"
        message={
          pendingImport
            ? `Replace your current workspace with the backup for "${pendingImport.profile.name}" (${pendingImport.courses.length} courses, ${pendingImport.classes.length} classes, ${pendingImport.assignments.length} assignments, ${pendingImport.notes.length} notes)?`
            : ''
        }
        confirmLabel="Replace & Import"
        destructive={false}
        onConfirm={() => {
          if (pendingImport) {
            onImportData(pendingImport);
            setProfile(pendingImport.profile);
            onNotify('Backup imported successfully.');
          }
          setPendingImport(null);
        }}
        onCancel={() => setPendingImport(null)}
      />

      <ConfirmDialog
        open={confirmReset}
        title="Restore Sample Data"
        message="This will replace your current courses, timetable, assignments, and notes with the default sample bilingual dataset."
        confirmLabel="Restore Samples"
        destructive={false}
        onConfirm={() => {
          onResetDemoData();
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />

      <ConfirmDialog
        open={confirmClear}
        title="Clear All Data"
        message="This will permanently delete all your courses, classes, assignments, and notes from this browser. Consider exporting a JSON backup first."
        confirmLabel="Clear Everything"
        onConfirm={() => {
          onClearAllData();
          setConfirmClear(false);
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
