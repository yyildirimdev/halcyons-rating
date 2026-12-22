import React, { createContext, useCallback, useContext, useState } from 'react';
import { getDb } from '../db/database';

export type Role = 'coach' | 'player';
export type Unit = 'OFF' | 'DEF';

export interface SessionUser {
  id: number;
  username: string;
  fullName: string;
  role: Role;
  unit: Unit | null;
}

interface AuthValue {
  user: SessionUser | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

// Giriş yapan kullanıcıyı tüm ekranlarda erişilebilir tutar.
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);

  const login = useCallback(async (username: string, password: string) => {
    const db = await getDb();
    const row = await db.getFirstAsync<{
      id: number;
      username: string;
      full_name: string;
      role: Role;
      unit: Unit | null;
    }>(
      'SELECT id, username, full_name, role, unit FROM users WHERE username = ? AND password = ?',
      [username.trim(), password],
    );
    if (!row) return false;
    setUser({
      id: row.id,
      username: row.username,
      fullName: row.full_name,
      role: row.role,
      unit: row.unit,
    });
    return true;
  }, []);

  const logout = useCallback(() => setUser(null), []);

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalı');
  return ctx;
}
