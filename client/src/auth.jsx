import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);
export const isStaff = (u) => ['superadmin', 'manager', 'employee'].includes(u?.role);
export const isManager = (u) => ['superadmin', 'manager'].includes(u?.role);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!localStorage.getItem('ph_token')) return setReady(true);
    api('/auth/me').then(setUser).catch(() => localStorage.removeItem('ph_token')).finally(() => setReady(true));
  }, []);
  const login = (data) => {
    localStorage.setItem('ph_token', data.token);
    setUser(data.user);
  };
  const logout = () => {
    localStorage.removeItem('ph_token');
    setUser(null);
  };
  return <AuthCtx.Provider value={{ user, ready, login, logout }}>{children}</AuthCtx.Provider>;
}
