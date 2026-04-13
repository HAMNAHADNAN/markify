// Core domain types for the Online Class Marker System

export type UserRole = 'student' | 'teacher';
export type AcademicYear = 'First' | 'Second' | 'Third' | 'Final';
export type Section = 'A' | 'B';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isVerified: boolean;
  university: string;
  department: string;
  year: AcademicYear | null;
  section: Section | null;
  createdAt: Date;
}

export interface Student extends User {
  role: 'student';
  year: AcademicYear;
  section: Section;
  enrollmentId: string;
}

export interface Teacher extends User {
  role: 'teacher';
  employeeId: string;
  courses: string[];
}

export interface Question {
  id: string;
  text: string;
  type: 'mcq' | 'essay';
  options?: string[];        // MCQ options
  correctAnswer?: number;    // index of correct MCQ option
  marks: number;
}

export interface Exam {
  id: string;
  title: string;
  description: string;
  teacherId: string;
  teacherName: string;
  university: string;
  department: string;
  year: AcademicYear | null;
  section: Section | null;
  targetYears: AcademicYear[];
  targetSections: Section[];
  course: string;
  questions: Question[];
  submissionsCount: number;
  submissions: TeacherSubmission[];
  reportGroups: TeacherReportGroup[];
  totalMarks: number;
  duration: number;           // minutes
  isPublished: boolean;
  createdAt: Date;
  scheduledFor?: Date;
  deadline?: Date;
}

export interface ExamAttempt {
  id: string;
  examId: string;
  studentId: string;
  answers: Record<string, number | string>; // questionId -> answer
  submittedAt: Date;
}

export interface Result {
  id: string;
  examId: string;
  examTitle: string;
  studentId: string;
  studentName: string;
  course: string;
  score: number;
  totalMarks: number;
  percentage: number;
  evaluatedAt: Date;
  isPublished: boolean;
}

export interface TeacherSubmission {
  id: string;
  examId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  university: string;
  department: string;
  year: AcademicYear;
  section: Section;
  score: number;
  totalMarks: number;
  percentage: number;
  evaluatedAt: Date;
}

export interface TeacherReportGroup {
  year: AcademicYear;
  section: Section;
  studentCount: number;
  averageScore: number;
  averagePercentage: number;
}
