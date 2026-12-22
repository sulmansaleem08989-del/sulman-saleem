import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDashboardStats,
  detectTextDirection,
  hasUrduScript,
  isDueSoon,
  isOverdue,
  parseNoteBlocks,
  sortAssignments,
  validateAssignment,
  validateBackupData,
  validateClassSession,
  validateCourse,
  validateNote,
  validateProfile,
  buildPdfFilename,
} from './studyLogic';
import { createSeedData } from '../data/seedData';

test('isOverdue flags only pending past-due assignments', () => {
  assert.equal(isOverdue({ dueDate: '2026-12-10', status: 'pending' }, '2026-12-15'), true);
  assert.equal(isOverdue({ dueDate: '2026-12-10', status: 'done' }, '2026-12-15'), false);
  assert.equal(isOverdue({ dueDate: '2026-12-15', status: 'pending' }, '2026-12-15'), false);
  assert.equal(isOverdue({ dueDate: '2026-12-20', status: 'pending' }, '2026-12-15'), false);
});

test('isDueSoon checks inclusive window for pending assignments', () => {
  assert.equal(isDueSoon({ dueDate: '2026-12-15', status: 'pending' }, '2026-12-15', 7), true);
  assert.equal(isDueSoon({ dueDate: '2026-12-22', status: 'pending' }, '2026-12-15', 7), true);
  assert.equal(isDueSoon({ dueDate: '2026-12-23', status: 'pending' }, '2026-12-15', 7), false);
  assert.equal(isDueSoon({ dueDate: '2026-12-14', status: 'pending' }, '2026-12-15', 7), false);
  assert.equal(isDueSoon({ dueDate: '2026-12-17', status: 'done' }, '2026-12-15', 7), false);
});

test('detectTextDirection and hasUrduScript accurately classify English, Urdu, and mixed text', () => {
  assert.equal(hasUrduScript('Binary Search Trees'), false);
  assert.equal(detectTextDirection('Binary Search Trees'), 'ltr');

  assert.equal(hasUrduScript('علامہ اقبال کا تصورِ خودی'), true);
  assert.equal(detectTextDirection('علامہ اقبال کا تصورِ خودی'), 'rtl');

  assert.equal(hasUrduScript('Khudi (خودی) means self-awareness'), true);
  assert.equal(detectTextDirection('Khudi (خودی) means self-awareness and dignity'), 'ltr');
});

test('parseNoteBlocks parses headings, bullets, ordered lists, and Urdu blocks', () => {
  const sample = `## تعارف
یہ اردو پیراگراف ہے۔

## Key Points
- First bullet
- دوسرا نکتہ

1. Step one
2. Step two`;

  const blocks = parseNoteBlocks(sample);
  assert.equal(blocks.length, 5);
  assert.equal(blocks[0].type, 'h2');
  assert.equal(blocks[0].dir, 'rtl');
  assert.equal(blocks[1].type, 'p');
  assert.equal(blocks[1].isUrdu, true);
  assert.equal(blocks[2].type, 'h2');
  assert.equal(blocks[2].dir, 'ltr');
  assert.equal(blocks[3].type, 'ul');
  if (blocks[3].type === 'ul') {
    assert.equal(blocks[3].items.length, 2);
    assert.equal(blocks[3].items[0].dir, 'ltr');
    assert.equal(blocks[3].items[1].dir, 'rtl');
  }
  assert.equal(blocks[4].type, 'ol');
});

test('computeDashboardStats matches seed data accurately', () => {
  const now = new Date(2026, 11, 21, 10, 0, 0);
  const seed = createSeedData(now);
  const stats = computeDashboardStats(seed, now);

  assert.equal(stats.totalCourses, 4);
  assert.equal(stats.todayClassCount, 2);
  assert.equal(stats.pendingAssignmentsCount, 4);
  assert.equal(stats.overdueCount, 1);
  assert.equal(stats.totalCredits, 12);
  assert.equal(stats.totalNotes, 3);
});

test('sortAssignments prioritizes pending overdue items before future and done items', () => {
  const sorted = sortAssignments(
    [
      { id: '1', title: 'Done', courseId: 'c', dueDate: '2026-12-01', priority: 'high', status: 'done' },
      { id: '2', title: 'Future', courseId: 'c', dueDate: '2026-12-30', priority: 'high', status: 'pending' },
      { id: '3', title: 'Overdue', courseId: 'c', dueDate: '2026-12-10', priority: 'low', status: 'pending' },
    ],
    '2026-12-20'
  );
  assert.deepEqual(
    sorted.map((a) => a.id),
    ['3', '2', '1']
  );
});

test('validation helpers enforce required fields and ranges', () => {
  assert.ok(validateProfile({ name: '', institute: '', program: '', semester: '' }).name);
  assert.equal(Object.keys(validateCourse({ name: 'Math', code: 'M101', teacher: 'Ali', credits: 3 })).length, 0);
  assert.ok(validateCourse({ name: 'Math', code: 'M101', teacher: 'Ali', credits: 20 }).credits);
  assert.ok(
    validateClassSession({
      courseId: 'c1',
      teacher: 'Ali',
      day: 'Monday',
      startTime: '11:00',
      endTime: '10:00',
      room: 'R1',
    }).endTime
  );
  assert.ok(validateAssignment({ title: '', courseId: '', dueDate: 'invalid', priority: 'urgent' }).dueDate);
  assert.ok(validateNote({ title: '', courseId: '', topic: '', content: '' }).content);
});

test('validateBackupData accepts valid backup and rejects malformed payloads', () => {
  const seed = createSeedData(new Date(2026, 11, 21));
  const ok = validateBackupData(seed);
  assert.equal(ok.error, null);
  assert.equal(ok.data?.courses.length, seed.courses.length);

  const bad1 = validateBackupData('not-an-object');
  assert.ok(bad1.error);

  const bad2 = validateBackupData({ profile: { name: 'Ali' }, courses: 'bad' });
  assert.ok(bad2.error);
});

test('buildPdfFilename produces safe lowercase pdf filename', () => {
  assert.equal(buildPdfFilename('CS-250: Binary Search Trees!'), 'cs-250-binary-search-trees.pdf');
  assert.equal(buildPdfFilename('علامہ اقبال'), 'studydesk-notes.pdf');
});
