import type { DayOfWeek, StudyData } from '../types/study';
import { getTodayDayName, shiftISODate } from '../utils/studyLogic';

export function createSeedData(now: Date = new Date()): StudyData {
  const todayDay: DayOfWeek = getTodayDayName(now);
  const altDay: DayOfWeek = todayDay === 'Monday' ? 'Wednesday' : 'Monday';
  const altDay2: DayOfWeek = todayDay === 'Tuesday' ? 'Thursday' : 'Tuesday';
  const altDay3: DayOfWeek = todayDay === 'Friday' ? 'Wednesday' : 'Friday';

  const isoNow = now.toISOString();

  return {
    version: 1,
    profile: {
      name: 'Amina Tariq',
      institute: 'National University of Sciences & Technology',
      program: 'BS Computer Science',
      semester: '4th Semester',
    },
    courses: [
      {
        id: 'crs_dsa',
        name: 'Data Structures & Algorithms',
        code: 'CS-250',
        teacher: 'Dr. Kamran Siddiqui',
        credits: 4,
        createdAt: isoNow,
      },
      {
        id: 'crs_phys',
        name: 'Applied Physics',
        code: 'PHY-104',
        teacher: 'Prof. Sana Mahmood',
        credits: 3,
        createdAt: isoNow,
      },
      {
        id: 'crs_urdu',
        name: 'Urdu Literature & Composition',
        code: 'URD-201',
        teacher: 'Dr. Rashid Hussain',
        credits: 2,
        createdAt: isoNow,
      },
      {
        id: 'crs_db',
        name: 'Database Systems',
        code: 'CS-220',
        teacher: 'Ms. Hira Nadeem',
        credits: 3,
        createdAt: isoNow,
      },
    ],
    classes: [
      {
        id: 'cls_1',
        courseId: 'crs_dsa',
        teacher: 'Dr. Kamran Siddiqui',
        day: todayDay,
        startTime: '09:00',
        endTime: '10:30',
        room: 'CS Block · Room 204',
      },
      {
        id: 'cls_2',
        courseId: 'crs_urdu',
        teacher: 'Dr. Rashid Hussain',
        day: todayDay,
        startTime: '11:30',
        endTime: '12:45',
        room: 'Humanities · Room 108',
      },
      {
        id: 'cls_3',
        courseId: 'crs_db',
        teacher: 'Ms. Hira Nadeem',
        day: altDay,
        startTime: '10:00',
        endTime: '11:30',
        room: 'Lab 3',
      },
      {
        id: 'cls_4',
        courseId: 'crs_phys',
        teacher: 'Prof. Sana Mahmood',
        day: altDay2,
        startTime: '14:00',
        endTime: '15:30',
        room: 'Science Hall · Room 312',
      },
      {
        id: 'cls_5',
        courseId: 'crs_dsa',
        teacher: 'Dr. Kamran Siddiqui',
        day: altDay3,
        startTime: '09:30',
        endTime: '11:00',
        room: 'Lab 1',
      },
    ],
    assignments: [
      {
        id: 'asg_1',
        title: 'Binary Search Tree Balancing Report',
        courseId: 'crs_dsa',
        dueDate: shiftISODate(now, -2),
        priority: 'high',
        status: 'pending',
        notes: 'Include AVL rotation diagrams and complexity table.',
      },
      {
        id: 'asg_2',
        title: 'ER Diagram for Library Portal',
        courseId: 'crs_db',
        dueDate: shiftISODate(now, 2),
        priority: 'high',
        status: 'pending',
        notes: 'Normalize schema up to 3NF with primary and foreign keys.',
      },
      {
        id: 'asg_3',
        title: 'Problem Set 4: Laws of Motion',
        courseId: 'crs_phys',
        dueDate: shiftISODate(now, 5),
        priority: 'medium',
        status: 'pending',
        notes: 'Attempt questions 1 through 8 with full derivations.',
      },
      {
        id: 'asg_4',
        title: 'Essay on Allama Iqbal’s Poetry (علامہ اقبال کی شاعری)',
        courseId: 'crs_urdu',
        dueDate: shiftISODate(now, 9),
        priority: 'low',
        status: 'pending',
        notes: 'Write 800 words in Urdu focusing on concept of Khudi.',
      },
      {
        id: 'asg_5',
        title: 'Stack & Queue Lab Exercise',
        courseId: 'crs_dsa',
        dueDate: shiftISODate(now, -5),
        priority: 'medium',
        status: 'done',
        notes: 'Submitted via portal.',
      },
    ],
    notes: [
      {
        id: 'note_1',
        courseId: 'crs_dsa',
        topic: 'Trees & Time Complexity',
        title: 'Binary Search Trees & AVL Rotations',
        content: `## Core Properties
- Every node in the left subtree has a value strictly smaller than the parent node.
- Every node in the right subtree has a value greater than the parent node.
- Average search, insert, and delete take O(log n) time when the tree stays balanced.

## Why Balancing Matters
- Inserting sorted data into a plain BST creates a skewed linked list of height n.
- AVL trees maintain a balance factor between -1 and +1 at every node.

## Common Rotations
- Left-Left (LL): perform a single right rotation.
- Right-Right (RR): perform a single left rotation.
- Left-Right (LR): left rotation on child, then right rotation on parent.
- Right-Left (RL): right rotation on child, then left rotation on parent.`,
        createdAt: isoNow,
        updatedAt: isoNow,
      },
      {
        id: 'note_2',
        courseId: 'crs_urdu',
        topic: 'فلسفۂ خودی (Philosophy of Khudi)',
        title: 'علامہ اقبال کا تصورِ خودی',
        content: `## تعارف
علامہ اقبال کے کلام میں خودی ایک مرکزی تصور ہے۔ خودی سے مراد خودشناسی، عزتِ نفس اور اپنی پوشیدہ صلاحیتوں کو پہچاننا ہے۔

## اہم نکات
- خودی تکبر نہیں بلکہ اپنے وجود اور مقصدِ حیات کا شعور ہے۔
- عشق اور عمل کے ذریعے انسان اپنی خودی کو بلند کرتا ہے۔
- تقلید کے بجائے تخلیق اور جدوجہد اقبال کا بنیادی پیغام ہے۔

## English Summary
- Iqbal defines Khudi as self-awareness, dignity, and purposeful action.
- Growth happens through continuous striving (Juhd-e-Musalsal) rather than passive imitation.`,
        createdAt: isoNow,
        updatedAt: isoNow,
      },
      {
        id: 'note_3',
        courseId: 'crs_db',
        topic: 'Normalization',
        title: 'Database Normal Forms (1NF to 3NF)',
        content: `## First Normal Form (1NF)
- Every column stores atomic (indivisible) values.
- No repeating groups or comma-separated lists inside a single cell.

## Second Normal Form (2NF)
- Already in 1NF and every non-key attribute depends on the full primary key.
- Eliminates partial dependencies in composite-key tables.

## Third Normal Form (3NF)
- Already in 2NF with no transitive dependencies between non-key columns.
- Keeps data updates consistent and avoids insertion/deletion anomalies.`,
        createdAt: isoNow,
        updatedAt: isoNow,
      },
    ],
  };
}
