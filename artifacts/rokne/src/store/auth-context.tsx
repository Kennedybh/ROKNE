import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

interface AuthUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
  crashSecret: string | null;
  name?: string | null;
}

interface AuthContextType {
  user: AuthUser | null;
  userId: string | null;
  crashSecret: string | null;
  guardianEnabled: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  setGuardianEnabled: (enabled: boolean) => void;
  login: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const BASE = import.meta.env.BASE_URL?.replace(/\/+$/, '') || '';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [guardianEnabled, setGuardianEnabledState] = useState<boolean>(() =>
    localStorage.getItem('rokne_guardian_enabled') === 'true'
  );

  useEffect(() => {
    let cancelled = false;

    fetch('/api/auth/user', { credentials: 'include' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<{ user: AuthUser | null }>;
      })
      .then((data) => {
        if (cancelled) return;
        const authUser = data.user ?? null;
        setUser(authUser);

        if (authUser?.id) {
          localStorage.setItem('rokne_user_id', authUser.id);
        } else {
          localStorage.removeItem('rokne_user_id');
        }

        if (authUser?.crashSecret) {
          localStorage.setItem('rokne_crash_secret', authUser.crashSecret);
        } else {
          localStorage.removeItem('rokne_crash_secret');
        }

        setIsLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setUser(null);
        setIsLoading(false);
      });

    return () => { cancelled = true; };
  }, []);

  const login = useCallback(() => {
    const returnTo = BASE || '/';
    const params = new URLSearchParams({ returnTo });
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (ref) params.set('ref', ref);
    window.location.href = `/api/login?${params.toString()}`;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('rokne_user_id');
    localStorage.removeItem('rokne_crash_secret');
    window.location.href = '/api/logout';
  }, []);

  const setGuardianEnabled = (enabled: boolean) => {
    localStorage.setItem('rokne_guardian_enabled', String(enabled));
    setGuardianEnabledState(enabled);
  };

  const userId = user?.id ?? null;
  const crashSecret = user?.crashSecret ?? localStorage.getItem('rokne_crash_secret');

  return (
    <AuthContext.Provider
      value={{
        user,
        userId,
        crashSecret,
        guardianEnabled,
        isLoading,
        isAuthenticated: !!user,
        setGuardianEnabled,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
