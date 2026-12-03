import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { loginRequest } from '../services/api';
import {
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  setAuthSession,
  tokenExpirado,
  type StoredUser,
} from '../services/authStorage';
import { subscribeUnauthorized } from '../services/authEvents';

export type AuthUser = StoredUser;

type AuthContextValue = {
  user: AuthUser | null;
  sessionReady: boolean;
  /** Administrador ou Gerente: painel de gestão, relatórios e assistente (mesma regra do site). */
  isGestao: boolean;
  login: (email: string, senha: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const PERFIS_GESTAO = ['Administrador', 'Gerente'];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await getStoredToken();
        const stored = await getStoredUser();
        if (cancelled) return;
        if (token && stored && !tokenExpirado(token)) {
          setUser(stored);
        } else if (token || stored) {
          await clearAuthSession();
        }
      } finally {
        if (!cancelled) setSessionReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => subscribeUnauthorized(() => setUser(null)), []);

  const login = useCallback(async (email: string, senha: string) => {
    const data = await loginRequest(email, senha);
    const u: AuthUser = {
      id: data.usuario.id,
      name: data.usuario.nome,
      email: data.usuario.email,
      perfil: data.usuario.perfil,
    };
    await setAuthSession(data.token, u);
    setUser(u);
  }, []);

  const logout = useCallback(async () => {
    await clearAuthSession();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      sessionReady,
      isGestao: !!user && PERFIS_GESTAO.includes(user.perfil),
      login,
      logout,
    }),
    [user, sessionReady, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
