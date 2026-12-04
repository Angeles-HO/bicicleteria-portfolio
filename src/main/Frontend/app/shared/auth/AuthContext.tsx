import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { API_BASE_URL } from '../../configs/app.constants';
import type { AuthUser, LoginResponse } from '../model/user.model';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthReady: boolean;
  isAuthenticating: boolean;
  login: (username: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  register: (username: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  forgotPassword: (
    username: string,
  ) => Promise<{ ok: boolean; message?: string; resetToken?: string }>;
  resetPassword: (
    username: string,
    token: string,
    newPassword: string,
  ) => Promise<{ ok: boolean; message?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const AUTH_STORAGE_KEY = 'bicicleteria.auth.user';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  useEffect(() => {
    const storedUser = window.localStorage.getItem(AUTH_STORAGE_KEY);

    if (!storedUser) {
      setIsAuthReady(true);
      return;
    }

    try {
      setUser(JSON.parse(storedUser) as AuthUser);
    } catch {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } finally {
      setIsAuthReady(true);
    }
  }, []);

  const authenticate = async (
    endpoint: 'login' | 'register',
    username: string,
    password: string,
  ) => {
    setIsAuthenticating(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = (await response
        .json()
        .catch(() => ({ message: 'No se pudo procesar la respuesta.' }))) as
        | LoginResponse
        | { message?: string };

      if (!response.ok || !('user' in data)) {
        return {
          ok: false,
          message: data.message ?? 'No se pudo completar la autenticacion.',
        };
      }

      setUser(data.user);
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data.user));

      return {
        ok: true,
        message: data.message,
      };
    } catch {
      return {
        ok: false,
        message: 'No se pudo conectar con el backend.',
      };
    } finally {
      setIsAuthenticating(false);
    }
  };

  const forgotPassword = async (username: string) => {
    setIsAuthenticating(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username }),
      });

      const data = (await response
        .json()
        .catch(() => ({ message: 'No se pudo procesar la respuesta.' }))) as {
        message?: string;
        resetToken?: string;
      };

      if (!response.ok) {
        return {
          ok: false,
          message: data.message ?? 'No se pudo generar recuperacion de contraseña.',
        };
      }

      return {
        ok: true,
        message: data.message,
        resetToken: data.resetToken,
      };
    } catch {
      return {
        ok: false,
        message: 'No se pudo conectar con el backend.',
      };
    } finally {
      setIsAuthenticating(false);
    }
  };

  const resetPassword = async (username: string, token: string, newPassword: string) => {
    setIsAuthenticating(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, token, newPassword }),
      });

      const data = (await response
        .json()
        .catch(() => ({ message: 'No se pudo procesar la respuesta.' }))) as {
        message?: string;
      };

      if (!response.ok) {
        return {
          ok: false,
          message: data.message ?? 'No se pudo restablecer la contraseña.',
        };
      }

      return {
        ok: true,
        message: data.message,
      };
    } catch {
      return {
        ok: false,
        message: 'No se pudo conectar con el backend.',
      };
    } finally {
      setIsAuthenticating(false);
    }
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthReady,
      isAuthenticating,
      login: async (username, password) => authenticate('login', username, password),
      register: async (username, password) => authenticate('register', username, password),
      forgotPassword,
      resetPassword,
      logout: () => {
        setUser(null);
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
      },
    }),
    [isAuthReady, isAuthenticating, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }

  return context;
}
