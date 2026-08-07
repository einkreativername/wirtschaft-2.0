import { createContext, useContext, useEffect, useState, useMemo, useCallback, type ReactNode } from 'react';
import { ApiClient, API_BASE } from './api.js';
import { PlausibleEvent } from './plausible.js';

export interface User {
  id: number;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string; // primary role (roles[0]) — für Backward-Compat
  roles: string[]; // alle Rollen, die der User innehat (Multi-Role, 2026-08-07)
  onboarded: boolean;
  referralCode?: string;
  inviteCreditsCents?: number;
  // Avatar-URL aus /users/me (nullable, kann fehlen wenn nie hochgeladen)
  image?: string | null;
  // Welle 10: Digital-Dorf-Aura-Privacy-Settings
  dorflifeAuraEnabled?: boolean;
  dorflifeAuraVisibility?: 'OPT_IN' | 'PUBLIC' | 'PRIVATE';
  dorflifeEmployeeId?: string | null;
}

/** Helper: prüfe ob User eine bestimmte Rolle hat (Multi-Role-aware) */
export function hasRole(user: User | null | undefined, role: string): boolean {
  if (!user) return false;
  if (user.roles && user.roles.length > 0) {
    return user.roles.includes(role);
  }
  // Fallback (alte Server-Responses ohne `roles`)
  return user.role === role;
}

export interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  api: ApiClient;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string, firstName: string, inviteCode?: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setOnboarded: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const STORAGE_KEY = 'wirtschaft-access-token';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() => {
    return localStorage.getItem(STORAGE_KEY);
  });
  const [isLoading, setLoading] = useState(true);

  const handleUnauthorized = useCallback(async () => {
    // Try silent refresh via cookie
    try {
      const response = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('refresh failed');
      const data = (await response.json()) as { accessToken: string };
      localStorage.setItem(STORAGE_KEY, data.accessToken);
      setAccessToken(data.accessToken);
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      setAccessToken(null);
      setUser(null);
      throw new Error('unauthorized');
    }
  }, []);

  const api = useMemo(
    () => new ApiClient({ getAccessToken: () => accessToken, setAccessToken: (t) => setAccessToken(t), onUnauthorized: handleUnauthorized }),
    [accessToken, handleUnauthorized],
  );

  // Sync token changes
  useEffect(() => {
    api.setToken(accessToken);
  }, [api, accessToken]);

  // Silent refresh on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (accessToken) {
          const { user: me } = await api.request<{ user: User }>('/auth/me');
          if (!cancelled) setUser(me);
        } else {
          // Try silent refresh
          try {
            await handleUnauthorized();
            const { user: me } = await api.request<{ user: User }>('/auth/me');
            if (!cancelled) setUser(me);
          } catch {
            // Not logged in, that's fine
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await api.request<{ accessToken: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem(STORAGE_KEY, data.accessToken);
      setAccessToken(data.accessToken);
      setUser(data.user);
      PlausibleEvent.login();
      return data.user;
    },
    [api],
  );

  const register = useCallback(
    async (email: string, password: string, firstName: string, inviteCode?: string) => {
      const data = await api.request<{ accessToken: string; user: User }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, firstName, inviteCode }),
      });
      localStorage.setItem(STORAGE_KEY, data.accessToken);
      setAccessToken(data.accessToken);
      setUser(data.user);
      PlausibleEvent.signup();
      return data.user;
    },
    [api],
  );

  const logout = useCallback(async () => {
    try {
      await api.request('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    localStorage.removeItem(STORAGE_KEY);
    setAccessToken(null);
    setUser(null);
  }, [api]);

  const refreshUser = useCallback(async () => {
    if (!accessToken) return;
    const { user: me } = await api.request<{ user: User }>('/auth/me');
    setUser(me);
  }, [api, accessToken]);

  const setOnboarded = useCallback(() => {
    setUser((u) => (u ? { ...u, onboarded: true } : u));
  }, []);

  const value: AuthContextValue = {
    user,
    isLoading,
    isAuthenticated: !!user,
    api,
    login,
    register,
    logout,
    refreshUser,
    setOnboarded,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
