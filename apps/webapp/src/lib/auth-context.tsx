import { createContext, useContext, useEffect, useState, useMemo, useCallback, useRef, type ReactNode } from 'react';
import { ApiClient } from './api.js';
import { refreshAccessToken, resetAuthRefreshState } from './authRefresh.js';
import { PlausibleEvent } from './plausible.js';
import { toast } from 'sonner';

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
  activeRole: string | null; // Welle 12 #W12-10: aktive View-Rolle (Multi-Role)
  setActiveRole: (role: string | null) => void;
  api: ApiClient;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string, firstName: string, inviteCode?: string) => Promise<User>;
  /** Übernimmt ein bereits ausgestelltes Token (Demo-Login) in denselben State wie login(). */
  establishSession: (accessToken: string, user: User) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setOnboarded: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const STORAGE_KEY = 'wirtschaft-access-token';
const ACTIVE_ROLE_KEY = 'wirtschaft-active-role';
// Welle 12 #W12-1: Access-Token TTL ist 15min (Server), Refresh alle 14min
// ist 1min vor Ablauf. Verhindert B-1 (Session-Wegfall).
const PROACTIVE_REFRESH_INTERVAL_MS = 14 * 60 * 1000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() => {
    return localStorage.getItem(STORAGE_KEY);
  });
  // Welle 12 #W12-10: aktive View-Rolle. null = primary role (user.role[0]).
  // Persistiert in localStorage, damit sie Page-Reload überlebt.
  const [activeRole, setActiveRoleState] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(ACTIVE_ROLE_KEY);
  });
  const setActiveRole = useCallback((role: string | null) => {
    setActiveRoleState(role);
    if (typeof window === 'undefined') return;
    if (role) localStorage.setItem(ACTIVE_ROLE_KEY, role);
    else localStorage.removeItem(ACTIVE_ROLE_KEY);
  }, []);
  const [isLoading, setLoading] = useState(true);

  const handleUnauthorized = useCallback(async (options?: { force?: boolean }): Promise<string> => {
    const token = await refreshAccessToken(options);
    if (!token) {
      localStorage.removeItem(STORAGE_KEY);
      setAccessToken(null);
      setUser(null);
      // Welle 12 #W12-1: User-Feedback bei Session-Expired. Toast ist einmalig
      // pro Page-Load (via sessionExpiredToastShown ref), nicht pro 401-Call.
      if (!sessionExpiredToastShown.current) {
        sessionExpiredToastShown.current = true;
        toast.error('Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.');
      }
      throw new Error('unauthorized');
    }
    localStorage.setItem(STORAGE_KEY, token);
    setAccessToken(token);
    return token;
  }, []);

  // Welle 12 #W12-1: Toast-Guard, damit 401-Loop nicht Tausende Toasts feuert.
  const sessionExpiredToastShown = useRef(false);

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
            // setAccessToken rendert erst danach einen neuen Client. Dieser
            // Effekt hält die Instanz vom ersten Render — Token vorher setzen,
            // sonst geht /auth/me ohne Bearer raus und kommt mit 401 zurück.
            const token = await handleUnauthorized();
            api.setToken(token);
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

  // Welle 12 #W12-1: Proaktiver Token-Refresh alle 14 Minuten.
  // Access-Token TTL ist 15min, Refresh-Token-Cookie 30 Tage.
  // 14min-Interval ist 1min Puffer, damit der User nie mitten in einer
  // Aktion mit expired Token erwischt wird.
  useEffect(() => {
    if (!accessToken) return;
    const interval = setInterval(() => {
      handleUnauthorized({ force: true }).catch(() => {
        // handleUnauthorized wirft nach Toast; wir schlucken den Fehler hier,
        // weil der echte Logout-Flow via sessionExpiredToastShown + setUser(null)
        // bereits in handleUnauthorized passiert ist.
      });
    }, PROACTIVE_REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [accessToken, handleUnauthorized]);

  const establishSession = useCallback((token: string, nextUser: User) => {
    resetAuthRefreshState();
    localStorage.setItem(STORAGE_KEY, token);
    setAccessToken(token);
    setUser(nextUser);
    // Welle 12 #W12-1: Reset Toast-Guard, sonst bekommt ein User der
    // sich nach Expire neu einloggt keinen neuen Toast beim nächsten Expire.
    sessionExpiredToastShown.current = false;
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await api.request<{ accessToken: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      establishSession(data.accessToken, data.user);
      PlausibleEvent.login();
      return data.user;
    },
    [api, establishSession],
  );

  const register = useCallback(
    async (email: string, password: string, firstName: string, inviteCode?: string) => {
      const data = await api.request<{ accessToken: string; user: User }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, firstName, inviteCode }),
      });
      establishSession(data.accessToken, data.user);
      PlausibleEvent.signup();
      return data.user;
    },
    [api, establishSession],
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
    // Welle 12 #W12-10: aktive Rolle bei Logout clearen
    if (typeof window !== 'undefined') {
      localStorage.removeItem(ACTIVE_ROLE_KEY);
    }
    setActiveRoleState(null);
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
    activeRole,
    setActiveRole,
    api,
    login,
    register,
    establishSession,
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
