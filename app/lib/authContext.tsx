import {
  createContext, useContext, useState,
  useCallback, useEffect, ReactNode,
} from 'react';
import { useRouter } from 'next/router';

interface Admin { id: string; email: string; name: string; }

interface AuthState {
  admin: Admin | null;
  accessToken: string | null;
  isLoading: boolean;
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  getValidToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const API = process.env.NEXT_PUBLIC_API_URL;

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<AuthState>({
    admin: null,
    accessToken: null,
    isLoading: true,
  });

  // On mount — try to restore session via refresh token
  useEffect(() => {
    const storedRefresh = localStorage.getItem('refreshToken');
    if (storedRefresh) {
      refreshSession(storedRefresh).finally(() =>
        setState((s) => ({ ...s, isLoading: false })),
      );
    } else {
      setState((s) => ({ ...s, isLoading: false }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshSession = async (token: string) => {
    try {
      const res = await fetch(`${API}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: token }),
      });

      if (!res.ok) throw new Error('Refresh failed');

      const data = await res.json();
      localStorage.setItem('refreshToken', data.refreshToken);
      setState({ admin: data.admin, accessToken: data.accessToken, isLoading: false });
    } catch {
      localStorage.removeItem('refreshToken');
      setState({ admin: null, accessToken: null, isLoading: false });
    }
  };

  const login = useCallback(async (email: string, password: string) => {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message ?? 'Login failed');
    }

    const data = await res.json();
    localStorage.setItem('refreshToken', data.refreshToken);
    setState({ admin: data.admin, accessToken: data.accessToken, isLoading: false });
    router.push('/admin');
  }, [router]);

  const logout = useCallback(async () => {
    if (state.accessToken) {
      await fetch(`${API}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${state.accessToken}` },
      }).catch(() => {});  // fire-and-forget — clear locally regardless
    }

    localStorage.removeItem('refreshToken');
    setState({ admin: null, accessToken: null, isLoading: false });
    router.push('/admin/login');
  }, [state.accessToken, router]);

  // Called by adminApi before every request — refreshes if token is stale
  const getValidToken = useCallback(async (): Promise<string | null> => {
    if (state.accessToken) return state.accessToken;

    const stored = localStorage.getItem('refreshToken');
    if (!stored) return null;

    await refreshSession(stored);
    return state.accessToken;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.accessToken]);

  return (
    <AuthContext.Provider value={{ ...state, login, logout, getValidToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}