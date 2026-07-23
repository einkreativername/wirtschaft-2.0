# Welle 4 Plan 02: TanStack-Query + api()-Wrapper + Auth-Context

> **Status:** Draft | **Repo:** wirtschaft-webapp | **Aufwand:** 1.5 Tage
> **Spec:** `docs/superpowers/specs/welle-4/README.md`

## Goal

HTTP-Layer (api-Wrapper) + State-Management (AuthContext + TanStack-Query) bereit.

## Architecture

```
src/lib/
├── api.ts                 # Fetch-Wrapper: Bearer-Header, 401-Refresh, Error-Envelope
├── auth.tsx               # AuthContext (Token, User, login, logout, refresh)
├── socket.ts              # Socket.io-Client (mit Auto-Connect nach Login)
├── react-query.ts         # QueryClient-Konfiguration
└── queries/               # Pro-Domain-Hooks
    ├── catalog.ts
    ├── pickup.ts
    ├── order.ts
    └── ...
```

## Task 1: api()-Wrapper

**Files:**
- Create: `src/lib/api.ts`
- Create: `src/lib/__tests__/api.test.ts`

**api.ts (Skizze — pattern aus Lexiclaw Bucket 10):**
```typescript
import { ApiError } from './errors';

const API_URL = import.meta.env.VITE_API_URL || '/api';

interface ApiOptions extends RequestInit {
  json?: any; // Auto-stringify
  skipAuth?: boolean;
}

let accessToken: string | null = null;
let refreshHandler: (() => Promise<void>) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function setRefreshHandler(handler: () => Promise<void>) {
  refreshHandler = handler;
}

export async function api<T = any>(path: string, opts: ApiOptions = {}): Promise<T> {
  const { json, skipAuth, ...fetchOpts } = opts;
  const url = path.startsWith('http') ? path : `${API_URL}${path}`;

  const headers = new Headers(fetchOpts.headers);
  if (json !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (!skipAuth && accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30_000);
  fetchOpts.signal = controller.signal;

  let res: Response;
  try {
    res = await fetch(url, {
      ...fetchOpts,
      headers,
      body: json !== undefined ? JSON.stringify(json) : fetchOpts.body,
    });
  } finally {
    clearTimeout(timeoutId);
  }

  // 401 → refresh and retry once
  if (res.status === 401 && !skipAuth && refreshHandler) {
    try {
      await refreshHandler();
      // Retry
      const newHeaders = new Headers(headers);
      if (accessToken) newHeaders.set('Authorization', `Bearer ${accessToken}`);
      res = await fetch(url, { ...fetchOpts, headers: newHeaders, body: json !== undefined ? JSON.stringify(json) : fetchOpts.body });
    } catch {
      throw new ApiError(401, 'UNAUTHORIZED', 'Session expired');
    }
  }

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new ApiError(
      res.status,
      errorBody.error?.code || 'INTERNAL_ERROR',
      errorBody.error?.message || res.statusText
    );
  }

  return res.json() as Promise<T>;
}

export const apiGet = <T = any>(path: string) => api<T>(path);
export const apiPost = <T = any>(path: string, json: any) => api<T>(path, { method: 'POST', json });
export const apiPatch = <T = any>(path: string, json: any) => api<T>(path, { method: 'PATCH', json });
export const apiDelete = <T = any>(path: string) => api<T>(path, { method: 'DELETE' });
```

**errors.ts:**
```typescript
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}
```

**Tests (Vitest + msw):**
- api() with 200: returns parsed JSON
- api() with 400: throws ApiError with code
- api() with 401: triggers refresh, retries
- api() with 401 + refresh fail: throws ApiError
- api() with timeout: throws AbortError
- Bearer-Header is set when accessToken exists

## Task 2: AuthContext (lib/auth.tsx)

**Files:**
- Create: `src/lib/auth.tsx`
- Create: `src/lib/__tests__/auth.test.tsx`

**auth.tsx (Skizze):**
```typescript
import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { api, apiPost, setAccessToken, setRefreshHandler, ApiError } from './api';

export type UserRole = 'CONSUMER' | 'PRODUCER' | 'MUNICIPAL' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  onboarded: boolean;
  image?: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const TOKEN_KEY = 'wirtschaft.access_token';
const REFRESH_KEY = 'wirtschaft.refresh_token';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize: load tokens from localStorage
  useEffect(() => {
    const access = localStorage.getItem(TOKEN_KEY);
    if (access) setAccessToken(access);
    setRefreshHandler(handleRefresh);
    setIsLoading(false);
  }, []);

  const handleRefresh = async () => {
    // Cookie-based refresh
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include', // HttpOnly-Cookie
      });
      if (!res.ok) throw new Error('Refresh failed');
      const { accessToken } = await res.json();
      setAccessToken(accessToken);
      localStorage.setItem(TOKEN_KEY, accessToken);
    } catch (err) {
      // Refresh failed → logout
      localStorage.removeItem(TOKEN_KEY);
      setAccessToken(null);
      setUser(null);
      throw err;
    }
  };

  const login = async (email: string, password: string) => {
    const { accessToken, user } = await apiPost<{ accessToken: string; user: User }>('/auth/login', { email, password });
    setAccessToken(accessToken);
    localStorage.setItem(TOKEN_KEY, accessToken);
    setUser(user);
  };

  const register = async (input: RegisterInput) => {
    const { accessToken, user } = await apiPost<{ accessToken: string; user: User }>('/auth/register', input);
    setAccessToken(accessToken);
    localStorage.setItem(TOKEN_KEY, accessToken);
    setUser(user);
  };

  const logout = async () => {
    try {
      await apiPost('/auth/logout', {});
    } catch {}
    localStorage.removeItem(TOKEN_KEY);
    setAccessToken(null);
    setUser(null);
  };

  const refresh = async () => {
    await handleRefresh();
    // Optionally re-fetch user
  };

  return (
    <AuthContext.Provider value={{
      user, isLoading, isAuthenticated: !!user,
      login, register, logout, refresh,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
```

**Tests:**
- AuthProvider: starts with isLoading=true
- login: sets user + token
- register: same as login
- logout: clears user + token
- useAuth outside provider: throws

## Task 3: TanStack-Query-Setup

**Files:**
- Create: `src/lib/react-query.ts`
- Modify: `src/App.tsx` (QueryClient-Provider einbinden)

**react-query.ts:**
```typescript
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 min
      gcTime: 10 * 60 * 1000,
    },
    mutations: {
      retry: 0,
    },
  },
});
```

## Task 4: First Query-Hook (catalog)

**Files:**
- Create: `src/lib/queries/catalog.ts`
- Create: `src/lib/queries/__tests__/catalog.test.ts`

**queries/catalog.ts (Skizze):**
```typescript
import { useQuery } from '@tanstack/react-query';
import { apiGet } from '../api';
import { useAuth } from '../auth';

export interface Product {
  id: string;
  name: string;
  price: number;
  unit: string;
  category: string;
  // ... weitere
}

export function useProducts(opts: { category?: string; search?: string } = {}) {
  const { isAuthenticated } = useAuth();
  const params = new URLSearchParams();
  if (opts.category) params.set('category', opts.category);
  if (opts.search) params.set('q', opts.search);
  const path = `/geo/search/products?${params.toString()}`;

  return useQuery({
    queryKey: ['products', opts],
    queryFn: () => apiGet<Product[]>(path),
    enabled: isAuthenticated,
  });
}
```

**Tests (mit MSW oder Mock):**
- useProducts: returns data on success
- useProducts: handles 401 (refresh)
- useProducts: cache invalidation on logout

## Task 5: Socket.io-Client

**Files:**
- Create: `src/lib/socket.ts`

**socket.ts (Skizze):**
```typescript
import { io, type Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function connectSocket(token: string): Socket {
  if (socket?.connected) return socket;
  socket = io(import.meta.env.VITE_API_URL, {
    path: '/ws',
    auth: { token },
    transports: ['websocket', 'polling'],
  });
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

export function getSocket(): Socket | null {
  return socket;
}
```

**Tests:**
- connectSocket: creates socket with token
- disconnectSocket: closes socket
- Re-connection logic (optional)

## Task 6: CookieConsentBanner (DSGVO-konform)

**Motivation:** 1.0 hat CookieConsentBanner (DSGVO-konform). 2.0 muss das auch haben.

**Files:**
- Create: `src/components/pwa/CookieConsentBanner.tsx`
- Create: `src/lib/consent.ts` (Consent-Storage-Helper)
- Create: `src/components/pwa/__tests__/CookieConsentBanner.test.tsx`

**lib/consent.ts:**
```typescript
export type ConsentLevel = 'essential' | 'analytics' | 'marketing';

const STORAGE_KEY = 'wirtschaft.consent';

export function getConsent(): ConsentLevel[] | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export function setConsent(levels: ConsentLevel[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(levels));
  // Disable scripts based on consent
  if (!levels.includes('analytics')) disableAnalytics();
  if (!levels.includes('marketing')) disableMarketing();
}

function disableAnalytics() {
  // Sentry-Init conditional
  // Track-Event no-op
}
function disableMarketing() {
  // Beta-Banner conditional
}
```

**CookieConsentBanner.tsx (Skizze):**
```tsx
import { useEffect, useState } from 'react';
import { getConsent, setConsent } from '@/lib/consent';

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (getConsent() === null) setVisible(true);
  }, []);

  if (!visible) return null;

  const accept = (level: 'all' | 'essential') => {
    setConsent(level === 'all' ? ['essential', 'analytics', 'marketing'] : ['essential']);
    setVisible(false);
  };

  return (
    <div className="fixed bottom-0 inset-x-0 z-50 bg-white border-t shadow-lg p-4">
      <div className="max-w-7xl mx-auto">
        <h3 className="font-semibold">🍪 Cookies & Tracking</h3>
        <p className="text-sm text-neutral-600 mt-1">
          Wir nutzen Cookies für essenzielle Funktionen, anonyme Analytics und Marketing. Du kannst selbst entscheiden.
        </p>
        {expanded && (
          <div className="mt-3 space-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked disabled /> Essenziell (immer aktiv)
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" /> Analytics (anonymisierte Nutzungs-Statistik)
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" /> Marketing (Beta-Banner, Newsletter)
            </label>
          </div>
        )}
        <div className="flex gap-2 mt-3">
          <button onClick={() => accept('all')} className="btn btn-primary">Alle akzeptieren</button>
          <button onClick={() => accept('essential')} className="btn btn-secondary">Nur essenzielle</button>
          <button onClick={() => setExpanded(!expanded)} className="btn btn-ghost">Einstellungen</button>
        </div>
      </div>
    </div>
  );
}
```

**Tests:**
- Banner nicht sichtbar wenn Consent bereits gegeben
- Banner erscheint wenn Consent null
- "Alle akzeptieren" speichert alle Levels
- "Nur essenzielle" speichert nur essential
- "Einstellungen" togglet expanded
- disable-Funktionen werden nach setConsent aufgerufen

## Task 7: Beta-Banner (Smart-Timing)

**Motivation:** 1.0 hat ein Beta-Banner mit Smart-Timing (delayMs 2500, reShowDaysAfterDismiss 30, reShowDaysAfterSignup 90, minVisitDurationMs 120000). Sollte 1:1 in 2.0 übernommen werden.

**Files:**
- Create: `src/components/marketing/BetaBanner.tsx`
- Create: `src/lib/beta-config.ts`
- Create: `src/components/marketing/__tests__/BetaBanner.test.tsx`

**lib/beta-config.ts:**
```typescript
export const BETA_CONFIG = {
  delayMs: 2500,                // Show after 2.5s
  reShowDaysAfterDismiss: 30,    // After "Later", re-show in 30d
  reShowDaysAfterSignup: 90,     // After signup, re-show in 90d
  minVisitDurationMs: 120000,   // Only show after 2min visit
  apiEndpoint: '/api/beta-signup',
  copy: {
    title: 'Werde Beta-Tester:in von WIRtschaft',
    subtitle: 'Teste Features früh, gib Feedback, gestalte mit.',
    emailPlaceholder: 'name@beispiel.de',
    submitButton: 'Jetzt anmelden',
    laterButton: 'Später',
    successMessage: 'Danke! Du bekommst in Kürze eine Bestätigung.',
    consentText: 'Ich willige ein, dass meine Angaben zur Kontaktaufnahme im Rahmen des Beta-Programms verarbeitet werden.',
  },
} as const;
```

**BetaBanner.tsx (Skizze — Smart-Timing-Pattern):**
```tsx
import { useEffect, useState } from 'react';
import { BETA_CONFIG } from '@/lib/beta-config';

const STORAGE_KEY = 'wirtschaft.beta.dismissedAt';
const SIGNUP_KEY = 'wirtschaft.beta.signupAt';

export function BetaBanner() {
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const checkShow = () => {
      const dismissedAt = localStorage.getItem(STORAGE_KEY);
      const signedUpAt = localStorage.getItem(SIGNUP_KEY);
      const now = Date.now();

      if (signedUpAt) {
        const reShowAfter = new Date(signedUpAt).getTime() + BETA_CONFIG.reShowDaysAfterSignup * 86400_000;
        if (now < reShowAfter) return;
      }
      if (dismissedAt) {
        const reShowAfter = new Date(dismissedAt).getTime() + BETA_CONFIG.reShowDaysAfterDismiss * 86400_000;
        if (now < reShowAfter) return;
      }

      // Only show after 2min visit
      const visitStart = Number(sessionStorage.getItem('visitStart') ?? Date.now());
      if (now - visitStart < BETA_CONFIG.minVisitDurationMs) return;

      setTimeout(() => setVisible(true), BETA_CONFIG.delayMs);
    };
    checkShow();
  }, []);

  if (!visible || submitted) return null;

  const dismiss = () => {
    localStorage.setItem(STORAGE_KEY, new Date().toISOString());
    setVisible(false);
  };

  const submit = async () => {
    await fetch(BETA_CONFIG.apiEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, timestamp: new Date().toISOString() }),
    });
    localStorage.setItem(SIGNUP_KEY, new Date().toISOString());
    setSubmitted(true);
  };

  return (
    <div className="fixed bottom-4 right-4 w-80 bg-white border rounded-lg shadow-xl p-4 z-40">
      <button onClick={dismiss} className="absolute top-2 right-2 text-neutral-500">×</button>
      <h3 className="font-semibold">{BETA_CONFIG.copy.title}</h3>
      <p className="text-sm text-neutral-600 mt-1">{BETA_CONFIG.copy.subtitle}</p>
      <input type="email" placeholder={BETA_CONFIG.copy.emailPlaceholder} value={email} onChange={(e) => setEmail(e.target.value)} className="w-full mt-3 px-3 py-2 border rounded" />
      <p className="text-xs text-neutral-500 mt-2">{BETA_CONFIG.copy.consentText}</p>
      <div className="flex gap-2 mt-3">
        <button onClick={submit} className="btn btn-primary flex-1">{BETA_CONFIG.copy.submitButton}</button>
        <button onClick={dismiss} className="btn btn-secondary">{BETA_CONFIG.copy.laterButton}</button>
      </div>
    </div>
  );
}
```

**Tests:**
- Banner nicht sichtbar wenn signed-up vor reShowDaysAfterSignup
- Banner nicht sichtbar wenn dismissed vor reShowDaysAfterDismiss
- Banner erscheint nach delayMs
- Banner submit speichert signedUpAt
- Banner dismiss speichert dismissedAt
- Banner submit ruft /api/beta-signup auf

## Definition of Done

- [ ] api() mit allen Features (Bearer, Refresh, Errors, Timeout)
- [ ] AuthContext mit login/register/logout/refresh
- [ ] TanStack-Query mit Defaults
- [ ] Erste Domain-Hooks (catalog)
- [ ] Socket.io-Client-Setup
- [ ] **CookieConsentBanner** DSGVO-konform (Akzeptieren/Only-Essential/Einstellungen)
- [ ] **BetaBanner** mit Smart-Timing (delayMs, reShowDays, minVisitDuration)
- [ ] Tests: ≥ 75% Coverage für api.ts, auth.tsx, consent.ts, beta-config.ts
- [ ] All Quality-Gates PASSED
