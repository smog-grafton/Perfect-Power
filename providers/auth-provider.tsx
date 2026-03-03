'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { LaravelUser } from '@/lib/laravel-api';
import {
  fetchUser,
  getLaravelApiUrl,
  login as apiLogin,
  logout as apiLogout,
} from '@/lib/laravel-api';

const TOKEN_KEY = 'caresync_token';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

type AuthContextValue = {
  data: { user: LaravelUser } | null;
  status: AuthStatus;
  login: (email: string, password: string) => Promise<void>;
  setSession: (token: string, user: LaravelUser) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<LaravelUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  const loadUser = useCallback(async (token: string) => {
    try {
      const u = await fetchUser(token);
      setUser(u);
      setStatus('authenticated');
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  useEffect(() => {
    if (!getLaravelApiUrl()) {
      setStatus('unauthenticated');
      return;
    }
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setStatus('unauthenticated');
      return;
    }
    loadUser(token);
  }, [loadUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const { token, user: u } = await apiLogin(email, password);
      localStorage.setItem(TOKEN_KEY, token);
      setUser(u);
      setStatus('authenticated');
    },
    []
  );

  const setSession = useCallback((token: string, u: LaravelUser) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(u);
    setStatus('authenticated');
  }, []);

  const logout = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      try {
        await apiLogout(token);
      } catch {
        /* ignore */
      }
      localStorage.removeItem(TOKEN_KEY);
    }
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    await loadUser(token);
  }, [loadUser]);

  const value: AuthContextValue = {
    data: user ? { user } : null,
    status,
    login,
    setSession,
    logout,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

/** Mirrors next-auth useSession() for easier migration. */
export function useSession() {
  const { data, status, refreshUser } = useAuth();
  return {
    data: data
      ? {
        user: {
          name: data.user.name,
          email: data.user.email,
          id: String(data.user.id),
        },
        expires: '',
      }
      : null,
    status: status === 'loading' ? 'loading' : status === 'authenticated' ? 'authenticated' : 'unauthenticated',
    update: refreshUser,
  };
}

export function signOut(callback?: () => void) {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    apiLogout(token).catch(() => {});
    localStorage.removeItem(TOKEN_KEY);
  }
  callback?.();
}
