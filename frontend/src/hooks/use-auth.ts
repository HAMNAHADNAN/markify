import { useState, useEffect, useSyncExternalStore } from 'react';
import type { User } from '@/types/models';
import { authManager } from '@/lib/auth-store';

export function useAuth() {
  const user = useSyncExternalStore(
    (cb) => authManager.subscribe(cb),
    () => authManager.getUser()
  );

  return {
    user,
    isAuthenticated: !!user,
    isStudent: user?.role === 'student',
    isTeacher: user?.role === 'teacher',
    login: authManager.login.bind(authManager),
    signup: authManager.signup.bind(authManager),
    verify: authManager.verifyAccount.bind(authManager),
    logout: authManager.logout.bind(authManager),
  };
}
