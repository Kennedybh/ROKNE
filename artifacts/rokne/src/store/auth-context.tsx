import React, { createContext, useContext, useState } from 'react';

interface AuthContextType {
  userId: string | null;
  crashSecret: string | null;
  guardianEnabled: boolean;
  setUserId: (id: string | null) => void;
  setCrashSecret: (secret: string | null) => void;
  setGuardianEnabled: (enabled: boolean) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserIdState] = useState<string | null>(() =>
    localStorage.getItem('rokne_user_id')
  );
  const [crashSecret, setCrashSecretState] = useState<string | null>(() =>
    localStorage.getItem('rokne_crash_secret')
  );
  const [guardianEnabled, setGuardianEnabledState] = useState<boolean>(() =>
    localStorage.getItem('rokne_guardian_enabled') === 'true'
  );

  const setUserId = (id: string | null) => {
    if (id) localStorage.setItem('rokne_user_id', id);
    else localStorage.removeItem('rokne_user_id');
    setUserIdState(id);
  };

  const setCrashSecret = (secret: string | null) => {
    if (secret) localStorage.setItem('rokne_crash_secret', secret);
    else localStorage.removeItem('rokne_crash_secret');
    setCrashSecretState(secret);
  };

  const setGuardianEnabled = (enabled: boolean) => {
    localStorage.setItem('rokne_guardian_enabled', String(enabled));
    setGuardianEnabledState(enabled);
  };

  const logout = () => {
    setUserId(null);
    setCrashSecret(null);
  };

  return (
    <AuthContext.Provider value={{ userId, crashSecret, guardianEnabled, setUserId, setCrashSecret, setGuardianEnabled, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
