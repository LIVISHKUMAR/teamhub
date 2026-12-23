import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { authApi } from '../services/api/auth/authApi';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('teamhub_token');
    if (!token) {
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then((me) => setUser(me))
      .catch(() => {
        localStorage.removeItem('teamhub_token');
        localStorage.removeItem('teamhub_refresh_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    localStorage.setItem('teamhub_token', res.accessToken);
    localStorage.setItem('teamhub_refresh_token', res.refreshToken);
    setUser(res.user);
  };

  const register = async (fullName: string, email: string, password: string) => {
    const res = await authApi.register({ fullName, email, password });
    localStorage.setItem('teamhub_token', res.accessToken);
    localStorage.setItem('teamhub_refresh_token', res.refreshToken);
    setUser(res.user);
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem('teamhub_refresh_token');
    try {
      await authApi.logout(refreshToken);
    } finally {
      localStorage.removeItem('teamhub_token');
      localStorage.removeItem('teamhub_refresh_token');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
