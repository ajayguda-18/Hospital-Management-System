import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, clearCsrfToken, refreshCsrfToken } from '../api/client';
import { queryClient } from '../api/queryClient';
import type { MeResponse } from '../types/api';

interface AuthContextValue {
  user: MeResponse | null;
  loading: boolean;
  refreshMe: () => Promise<MeResponse | null>;
  login: (email: string, password: string) => Promise<MeResponse>;
  register: (payload: {
    email: string;
    password: string;
    fullName: string;
    dateOfBirth?: string;
    phone?: string;
  }) => Promise<MeResponse>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async (): Promise<MeResponse | null> => {
    try {
      const { data } = await api.get<MeResponse>('/auth/me');
      setUser(data);
      return data;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await refreshCsrfToken();
      } catch {
        // Ignore initial CSRF fetch error until next attempt
      }
      await refreshMe();
      setLoading(false);
    })();
  }, [refreshMe]);

  const login = useCallback(async (email: string, password: string): Promise<MeResponse> => {
    queryClient.clear();
    await refreshCsrfToken();
    const { data } = await api.post<MeResponse>('/auth/login', { email, password });
    await refreshCsrfToken();
    setUser(data);
    return data;
  }, []);

  const register = useCallback(
    async (payload: {
      email: string;
      password: string;
      fullName: string;
      dateOfBirth?: string;
      phone?: string;
    }): Promise<MeResponse> => {
      queryClient.clear();
      await refreshCsrfToken();
      const { data } = await api.post<MeResponse>('/auth/register', {
        ...payload,
        dateOfBirth: payload.dateOfBirth || undefined,
        phone: payload.phone || undefined,
      });
      await refreshCsrfToken();
      setUser(data);
      return data;
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      clearCsrfToken();
      queryClient.clear();
      setUser(null);
      try {
        await refreshCsrfToken();
      } catch {
        // Ignore
      }
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, refreshMe, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
