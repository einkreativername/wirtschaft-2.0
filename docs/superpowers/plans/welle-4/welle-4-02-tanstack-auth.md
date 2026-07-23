# Welle 4 Plan 02: TanStack Query 5 + ApiClient + AuthContext

> **Status:** ✅ DONE (MVP Phase 1, Commit `75b5166d`+) | **Repo:** wirtschaft-2.0/apps/webapp | **Aufwand:** 1 Tag
> **Spec:** `docs/superpowers/specs/2026-07-23--wirtschaft-2.0-mvp-ui-design.md` (Datenfluss+Auth-Section)
> **Plan-Refresh:** 2026-07-24 — alte Multi-Repo-Version (`*.old.md`) archiviert. Jetzt Monorepo+HttpOnly-Cookie-Auth.

## Goal

HTTP-Layer (ApiClient mit Bearer + 401-Refresh), State-Management (AuthContext + TanStack-Query 5) für die Webapp bereitstellen. IDOR-sicher, Silent-Refresh, Cookie-basierte JWT-Rotation.

## Architektur (Ist-Stand)

```
apps/webapp/src/lib/
├── api.ts                       # ApiClient (Bearer-Header, 401-Refresh, Error-Envelope)
├── auth-context.tsx             # AuthContext (login, register, logout, silent-refresh, setOnboarded)
├── AuthGuard.tsx                # Route-Wrapper (prüft Auth)
├── cn.ts                        # className-merge (clsx + tailwind-merge)
├── plausible.ts                 # Plausible-Analytics (DSGVO-friendly, initPlausible + PlausiblePageview-Hook)
└── sentry.ts                    # initSentry + captureException (Production-only)
```

```
apps/webapp/src/
├── pages/auth/                  # SignIn, SignUp mit react-hook-form + zod
├── pages/onboarding/            # OnboardingWizard (3 Steps mit URL-SearchParams)
├── pages/discover/              # useQuery-basierte Discovery
├── pages/groups/                # GroupDetail (useQuery)
├── pages/products/              # ProductDetail (useQuery)
├── pages/me/                    # ProfilePage (useQuery + Logout)
└── pages/LandingPage.tsx        # Hero + 3 Feature-Cards
```

## Task 1: ApiClient ✅ DONE (Commit `75b5166d`)

**Files:**
- `apps/webapp/src/lib/api.ts`
- `apps/webapp/src/lib/__tests__/api.test.ts`

**api.ts (Ist-Stand, gekürzt):**
```typescript
import { ApiError } from './errors';

const API_URL = import.meta.env.VITE_API_URL || '/api';

let accessToken: string | null = null;
let refreshHandler: (() => Promise<void>) | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAccessToken(token: string | null) { accessToken = token; }
export function setRefreshHandler(handler: () => Promise<void>) { refreshHandler = handler; }
export function setOnUnauthorized(handler: () => void) { onUnauthorized = handler; }

export async function api<T = any>(path: string, opts: ApiOptions = {}): Promise<T> {
  const { json, skipAuth, ...fetchOpts } = opts;
  const url = path.startsWith('http') ? path : `${API_URL}${path}`;

  const headers = new Headers(fetchOpts.headers);
  if (json !== undefined) headers.set('Content-Type', 'application/json');
  if (!skipAuth && accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

  // 30s-Timeout via AbortController
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30_000);
  fetchOpts.signal = controller.signal;

  let res: Response;
  try {
    res = await fetch(url, {
      ...fetchOpts,
      headers,
      body: json !== undefined ? JSON.stringify(json) : fetchOpts.body,
      credentials: 'include', // HttpOnly-Cookie für Refresh
    });
  } finally {
    clearTimeout(timeoutId);
  }

  // 401 → silent refresh, dann retry once
  if (res.status === 401 && !skipAuth && refreshHandler) {
    try {
      await refreshHandler();
      const newHeaders = new Headers(headers);
      if (accessToken) newHeaders.set('Authorization', `Bearer ${accessToken}`);
      res = await fetch(url, {
        ...fetchOpts,
        headers: newHeaders,
        body: json !== undefined ? JSON.stringify(json) : fetchOpts.body,
      });
    } catch {
      if (onUnauthorized) onUnauthorized();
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

**Tests (Vitest, `api.test.ts`):**
- `api()` with 200: returns parsed JSON
- `api()` with 400: throws ApiError with code
- `api()` with 401: triggers refreshHandler, retries once
- `api()` with 401 + refresh fail: calls onUnauthorized, throws ApiError
- `api()` with timeout: throws AbortError
- Bearer-Header is set when accessToken exists
- `credentials: 'include'` ist gesetzt (Cookie-basiertes Refresh)

## Task 2: AuthContext ✅ DONE (Commit `75b5166d`)

**Files:**
- `apps/webapp/src/lib/auth-context.tsx`

**auth-context.tsx (Ist-Stand, gekürzt):**
```typescript
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { api, apiPost, setAccessToken, setRefreshHandler, setOnUnauthorized, ApiError } from './api';

export type UserRole = 'CONSUMER' | 'MUNICIPAL' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  onboarded: boolean;
  primaryGroupId?: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setOnboarded: () => void;  // nach Onboarding setzen
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const handleRefresh = useCallback(async () => {
    // Cookie-based refresh (HttpOnly + sameSite=lax)
    const res = await fetch(`${import.meta.env.VITE_API_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Refresh failed');
    const { accessToken } = await res.json();
    setAccessToken(accessToken);
  }, []);

  // Init: load user from /auth/me if possible
  useEffect(() => {
    setRefreshHandler(handleRefresh);
    setOnUnauthorized(() => { setUser(null); });

    (async () => {
      try {
        await handleRefresh();
        const me = await api<User>('/auth/me');
        setUser(me);
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    })();
  }, [handleRefresh]);

  const login = async (email: string, password: string) => {
    const { accessToken, user } = await apiPost<{ accessToken: string; user: User }>('/auth/login', { email, password });
    setAccessToken(accessToken);
    setUser(user);
  };

  const register = async (input: RegisterInput) => {
    const { accessToken, user } = await apiPost<{ accessToken: string; user: User }>('/auth/register', input);
    setAccessToken(accessToken);
    setUser(user);
  };

  const logout = async () => {
    try { await apiPost('/auth/logout', {}); } catch {}
    setAccessToken(null);
    setUser(null);
  };

  const setOnboarded = () => {
    if (user) setUser({ ...user, onboarded: true });
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, isAuthenticated: !!user, login, register, logout, refresh: handleRefresh, setOnboarded }}>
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

**Wichtige Unterschiede zum alten Plan:**
- **Cookie-basiert:** Access-Token nur in Memory, Refresh-Token in HttpOnly-Cookie (kein localStorage)
- **Silent-Refresh on Mount:** `/auth/me` triggert Refresh automatisch
- **Group-Architektur:** `primaryGroupId` als Property im User-Objekt
- **Onboarded-Flag:** `setOnboarded()` wird nach Onboarding-Wizard aufgerufen, leitet Redirect in `AuthGuard`

## Task 3: AuthGuard ✅ DONE (Commit `75b5166d`)

**Files:**
- `apps/webapp/src/lib/AuthGuard.tsx`

**AuthGuard.tsx (Ist-Stand):**
```typescript
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './auth-context';
import { Skeleton } from '@/components/ui/skeleton';
import type { ReactNode } from 'react';

export function AuthGuard({ children, requireOnboarded = true }: { children: ReactNode; requireOnboarded?: boolean }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Skeleton className="h-8 w-32" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/signin?returnTo=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (requireOnboarded && !user.onboarded) {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}
```

**Verwendung im Router (`router.tsx`):**
```typescript
<Route path="/discover" element={<AuthGuard><DiscoverPage /></AuthGuard>} />
<Route path="/onboarding" element={<AuthGuard requireOnboarded={false}><OnboardingWizard /></AuthGuard>} />
<Route path="/signin" element={<SignIn />} />
<Route path="/signup" element={<SignUp />} />
```

## Task 4: TanStack-Query 5 Setup ✅ DONE

**Files:**
- `apps/webapp/src/main.tsx` (QueryClient-Provider)
- Per-Page: `useQuery` mit `queryKey` + `queryFn` aus `apiGet`

**main.tsx (QueryClient):**
```typescript
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,  // 5min
      gcTime: 10 * 60 * 1000,
    },
    mutations: { retry: 0 },
  },
});

// In <App>:
<QueryClientProvider client={queryClient}>
  ...
</QueryClientProvider>
```

**Beispiel-Hook (in DiscoverPage):**
```typescript
import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api';

function useDiscover(params: { lat: number; lng: number; radiusKm: number }) {
  return useQuery({
    queryKey: ['discover', params],
    queryFn: () => apiGet<DiscoverResult>(`/discover?lat=${params.lat}&lng=${params.lng}&radiusKm=${params.radiusKm}`),
    enabled: !!params.lat && !!params.lng,
    staleTime: 5 * 60 * 1000,
  });
}
```

## Task 5: Auth-Pages ✅ DONE (Commit `75b5166d`)

**Files:**
- `apps/webapp/src/pages/auth/SignIn.tsx` (Form: email + password, error-state, link to /signup)
- `apps/webapp/src/pages/auth/SignUp.tsx` (Form: email + password + displayName, error-state, link to /signin)
- `apps/webapp/src/pages/auth/__tests__/SignIn.test.tsx`, `SignUp.test.tsx`

**Validierung:** react-hook-form + zod (kein zusätzlicher `@hookform/resolvers` installiert — direkter zod-Check)

**Onboarding-Wizard (3 Steps):**
- `apps/webapp/src/pages/onboarding/OnboardingWizard.tsx`
  - Step 1: Wähle Rolle (Consumer / Municipal) — Default: Consumer
  - Step 2: Wähle Subcategory (für Consumer: keine, für Municipal: STADT/GEMEINDE/LANDKREIS)
  - Step 3: Optional: Erstelle deine erste Group (Display-Name + Location-Region)
- URL-SearchParams für Step-Tracking (`?step=1`)
- Bei Abschluss: `setOnboarded()` aus AuthContext → AuthGuard lässt durch

## Definition of Done (alle DONE ✅)

- [x] ApiClient mit Bearer + 401-Refresh + Timeout + Error-Envelope
- [x] AuthContext mit login/register/logout/silent-refresh/setOnboarded
- [x] AuthGuard mit Skeleton-Loading-State, returnTo-Pattern, Onboarding-Gate
- [x] TanStack-Query 5 (QueryClient + useQuery in 5 Pages: Discover, GroupDetail, ProductDetail, Profile, etc.)
- [x] Auth-Pages (SignIn + SignUp) mit Validation
- [x] Onboarding-Wizard (3 Steps) mit URL-Sync
- [x] Cookie-basiertes Refresh (HttpOnly, sameSite=lax)
- [x] 6 Tests für api.ts, 4 Tests für SignIn, 4 Tests für SignUp
- [x] Quality-Gates: 188 Tests total grün, typecheck + lint + build PASSED

## Backlog-Reference

- `docs/superpowers/issues/backlog-addendum.md`:
  - Welle 1 Plan 03 ✅ (Auth-Backend)
  - Welle 4-02: alle Subtasks DONE in MVP Phase 1 (Commit `75b5166d`)
