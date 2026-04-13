import type { AcademicYear, Section, User } from '@/types/models';
import {
  fetchCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  signup as signupRequest,
  tokenStorage,
  verifyAccount as verifyAccountRequest,
} from './api';

type AuthListener = (user: User | null) => void;

const USER_STORAGE_KEY = 'classmarker_user';
const LAST_ACTIVITY_KEY = 'classmarker_last_activity';
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;

class AuthManager {
  private static instance: AuthManager;
  private currentUser: User | null = null;
  private listeners: AuthListener[] = [];
  private inactivityTimer: ReturnType<typeof setTimeout> | null = null;

  private reviveUser(user: User): User {
    return {
      ...user,
      createdAt: new Date(user.createdAt),
    };
  }

  private persistUser(user: User | null) {
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      return;
    }

    localStorage.removeItem(USER_STORAGE_KEY);
  }

  private markActivity() {
    if (!tokenStorage.get()) return;
    localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
    this.scheduleInactivityLogout();
  }

  private scheduleInactivityLogout() {
    if (this.inactivityTimer) {
      clearTimeout(this.inactivityTimer);
      this.inactivityTimer = null;
    }

    const token = tokenStorage.get();
    if (!token) return;

    const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || Date.now());
    const remaining = Math.max(INACTIVITY_TIMEOUT_MS - (Date.now() - lastActivity), 0);

    this.inactivityTimer = setTimeout(() => {
      this.clearLocalAuth();
    }, remaining);
  }

  private clearLocalAuth() {
    this.currentUser = null;
    tokenStorage.clear();
    localStorage.removeItem(LAST_ACTIVITY_KEY);
    this.persistUser(null);
    sessionStorage.removeItem('classmarker_pending');
    this.emit();
  }

  private syncFromStorage() {
    const token = tokenStorage.get();
    const storedUser = localStorage.getItem(USER_STORAGE_KEY);
    if (!token || !storedUser) {
      if (this.inactivityTimer) {
        clearTimeout(this.inactivityTimer);
        this.inactivityTimer = null;
      }
      this.currentUser = null;
      this.emit();
      return;
    }

    try {
      this.currentUser = this.reviveUser(JSON.parse(storedUser));
      this.scheduleInactivityLogout();
      this.emit();
    } catch {
      this.clearLocalAuth();
    }
  }

  private setupActivityTracking() {
    if (typeof window === 'undefined') return;

    const activityEvents: Array<keyof WindowEventMap> = ['click', 'keydown', 'mousemove', 'scroll', 'focus'];
    activityEvents.forEach((eventName) => {
      window.addEventListener(eventName, this.markActivity.bind(this), { passive: true });
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.markActivity();
      }
    });

    window.addEventListener('storage', (event) => {
      if ([USER_STORAGE_KEY, LAST_ACTIVITY_KEY, 'classmarker_token'].includes(event.key || '')) {
        this.syncFromStorage();
      }
    });
  }

  private constructor() {
    const stored = localStorage.getItem(USER_STORAGE_KEY);
    if (stored) {
      try {
        this.currentUser = this.reviveUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem(USER_STORAGE_KEY);
      }
    }

    this.setupActivityTracking();
    this.scheduleInactivityLogout();
  }

  static getInstance(): AuthManager {
    if (!AuthManager.instance) {
      AuthManager.instance = new AuthManager();
    }
    return AuthManager.instance;
  }

  subscribe(listener: AuthListener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private emit() {
    this.listeners.forEach(l => l(this.currentUser));
  }

  getUser(): User | null {
    return this.currentUser;
  }

  async hydrate() {
    const token = tokenStorage.get();
    if (!token) return null;

    try {
      const user = await fetchCurrentUser(token);
      this.currentUser = user;
      this.persistUser(user);
      this.markActivity();
      this.emit();
      return user;
    } catch {
      this.clearLocalAuth();
      return null;
    }
  }

  async login(email: string, password: string): Promise<User> {
    const { token, user } = await loginRequest({ email, password });
    tokenStorage.set(token);
    this.currentUser = this.reviveUser(user);
    this.persistUser(user);
    this.markActivity();
    this.emit();
    return user;
  }

  async signup(data: {
    name: string;
    email: string;
    password: string;
    role: 'student' | 'teacher';
    university: string;
    department: string;
    year?: AcademicYear;
    section?: Section;
  }): Promise<{ requiresVerification: boolean; userId: string; verificationCode: string; expiresAt: string }> {
    const result = await signupRequest(data);
    sessionStorage.setItem('classmarker_pending', JSON.stringify({
      userId: result.userId,
      email: data.email,
      verificationCode: result.verificationCode,
      expiresAt: result.expiresAt,
    }));
    return result;
  }

  async verifyAccount(code: string): Promise<User> {
    const pending = sessionStorage.getItem('classmarker_pending');
    if (!pending) throw new Error('No pending verification');

    const pendingData = JSON.parse(pending) as { userId: string };
    const { token, user } = await verifyAccountRequest({ userId: pendingData.userId, code });
    sessionStorage.removeItem('classmarker_pending');
    tokenStorage.set(token);
    this.currentUser = this.reviveUser(user);
    this.persistUser(user);
    this.markActivity();
    this.emit();
    return user;
  }

  async logout() {
    const token = tokenStorage.get();
    if (token) {
      try {
        await logoutRequest(token);
      } catch {
        // Clear local state even if the session is already invalid server-side.
      }
    }

    this.clearLocalAuth();
  }
}

export const authManager = AuthManager.getInstance();
