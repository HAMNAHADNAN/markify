import type { AcademicYear, Exam, Result, Section, TeacherSubmission, User } from '@/types/models';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const TOKEN_KEY = 'classmarker_token';

type RequestOptions = {
  method?: string;
  body?: unknown;
  token?: string | null;
};

export type SignupResponse = {
  requiresVerification: boolean;
  userId: string;
  verificationCode: string;
  expiresAt: string;
};

export type AuthResponse = {
  token: string;
  expiresAt: string;
  user: User;
};

export type StudentDashboardResponse = {
  exams: Exam[];
  results: Result[];
  attemptedExamIds: string[];
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || 'Request failed');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

function reviveUser(user: User): User {
  return {
    ...user,
    createdAt: new Date(user.createdAt),
  };
}

function reviveExam(exam: Exam): Exam {
  return {
    ...exam,
    submissions: (exam.submissions || []).map(reviveTeacherSubmission),
    reportGroups: exam.reportGroups || [],
    createdAt: new Date(exam.createdAt),
    scheduledFor: exam.scheduledFor ? new Date(exam.scheduledFor) : undefined,
    deadline: exam.deadline ? new Date(exam.deadline) : undefined,
  };
}

function reviveResult(result: Result): Result {
  return {
    ...result,
    evaluatedAt: new Date(result.evaluatedAt),
  };
}

function reviveTeacherSubmission(submission: TeacherSubmission): TeacherSubmission {
  return {
    ...submission,
    evaluatedAt: new Date(submission.evaluatedAt),
  };
}

export const tokenStorage = {
  get() {
    return localStorage.getItem(TOKEN_KEY);
  },
  set(token: string) {
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
  },
};

export async function signup(payload: {
  name: string;
  email: string;
  password: string;
  role: 'student' | 'teacher';
  university: string;
  department: string;
  year?: AcademicYear;
  section?: Section;
}) {
  return request<SignupResponse>('/auth/signup', {
    method: 'POST',
    body: payload,
  });
}

export async function verifyAccount(payload: { userId: string; code: string }) {
  const result = await request<AuthResponse>('/auth/verify', {
    method: 'POST',
    body: payload,
  });

  return {
    ...result,
    user: reviveUser(result.user),
  };
}

export async function login(payload: { email: string; password: string }) {
  const result = await request<AuthResponse>('/auth/login', {
    method: 'POST',
    body: payload,
  });

  return {
    ...result,
    user: reviveUser(result.user),
  };
}

export async function fetchCurrentUser(token: string) {
  const result = await request<{ user: User }>('/auth/me', { token });
  return reviveUser(result.user);
}

export async function logout(token: string) {
  await request('/auth/logout', {
    method: 'POST',
    token,
  });
}

export async function fetchTeacherExams(token: string) {
  const result = await request<{ exams: Exam[] }>('/exams/teacher', { token });
  return result.exams.map(reviveExam);
}

export async function fetchTeacherExam(token: string, examId: string) {
  const result = await request<{ exam: Exam }>(`/exams/teacher/${examId}`, { token });
  return reviveExam(result.exam);
}

export async function createTeacherExam(
  token: string,
  payload: Omit<Exam, 'id' | 'teacherId' | 'teacherName' | 'totalMarks' | 'isPublished' | 'createdAt' | 'year' | 'section'>,
) {
  const result = await request<{ exam: Exam }>('/exams/teacher', {
    method: 'POST',
    token,
    body: payload,
  });
  return reviveExam(result.exam);
}

export async function fetchStudentDashboard(token: string) {
  const result = await request<StudentDashboardResponse>('/exams/student/dashboard', { token });
  return {
    ...result,
    exams: result.exams.map(reviveExam),
    results: result.results.map(reviveResult),
  };
}

export async function fetchStudentExam(token: string, examId: string) {
  const result = await request<{ exam: Exam }>(`/exams/${examId}`, { token });
  return reviveExam(result.exam);
}

export async function submitStudentExam(token: string, examId: string, answers: Record<string, number>) {
  const result = await request<{ result: Result }>(`/exams/${examId}/submit`, {
    method: 'POST',
    token,
    body: { answers },
  });
  return reviveResult(result.result);
}
