import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, ApiError, getToken, setToken } from '../lib/api';
import type { CurrentUser } from '../types/api';

type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

interface AuthContextValue {
  user: CurrentUser | null;
  status: AuthStatus;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  const loadUser = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setStatus('anonymous');
      return;
    }
    try {
      const current = await api.me();
      setUser(current);
      setStatus('authenticated');
    } catch (error) {
      // Token inválido/expirado -> sesión limpia.
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        setToken(null);
      }
      setUser(null);
      setStatus('anonymous');
    }
  }, []);

  useEffect(() => {
    void loadUser();
  }, [loadUser]);

  const login = useCallback(async (email: string, password: string) => {
    const token = await api.login(email, password);
    setToken(token.accessToken);
    try {
      const current = await api.me();
      // Verificación de permisos: /admin/* responde 403 a usuarios sin rol admin.
      try {
        await api.listUsers({ limit: 1 });
      } catch (error) {
        if (error instanceof ApiError && error.status === 403) {
          throw new ApiError(403, 'Tu cuenta no tiene permisos de administrador.');
        }
        // Otros errores (red, 5xx) no invalidan la sesión.
      }
      setUser(current);
      setStatus('authenticated');
    } catch (error) {
      setToken(null);
      setUser(null);
      setStatus('anonymous');
      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setStatus('anonymous');
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, login, logout, refresh: loadUser }),
    [user, status, login, logout, loadUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return context;
}
