# W13-1 — Error-Pages (404, 500, Network)

> **Status:** Draft
> **Aufwand:** 0.5d
> **Spec:** `docs/superpowers/specs/welle-13.md` (AD-13.1, AD-13.2)

## Goal

Jeder Fehler-State hat eine dedizierte, freundliche UI:
- 404 Not Found (Route existiert nicht)
- 500 Server Error (Backend kaputt)
- Network-Failure (API nicht erreichbar)
- Auth-Error (Token expired, server unreachable)

## Scope

### A. UI-Primitives

| Datei | Zweck |
|---|---|
| `apps/webapp/src/components/ui/ErrorState.tsx` | Generische Error-Component (icon + title + description + retry) |
| `apps/webapp/src/components/ui/RetryBanner.tsx` | Top-Banner mit "Verbindung fehlgeschlagen — Erneut versuchen" |

### B. Pages

| Datei | Route | Wann |
|---|---|---|
| `apps/webapp/src/pages/errors/NotFound.tsx` | `*` (catch-all) | Route matched nicht |
| `apps/webapp/src/pages/errors/ServerError.tsx` | `/500` (manuell erreichbar) | Manueller Test |
| `apps/webapp/src/pages/errors/Offline.tsx` | `/offline` (auto) | `navigator.onLine === false` |

### C. Hookup

- **Router**: `<Route path="*" element={<NotFound />} />` am Ende der `AnimatedRoutes`
- **ErrorBoundary**: erweitert um zentrale ErrorPage mit Sentry-Report-Button (wenn DSN gesetzt)
- **API-Client**: `api.ts:request()` wirft NetworkError → `useQuery` zeigt RetryBanner statt Default-Toast
- **Offline-Detection**: `useOnlineStatus()` Hook in AppShell → zeigt OfflinePage statt AppShell

### D. ErrorMessage-Humanisierung

Bestehende API-Errors sind oft technisch (`"Failed to fetch"`, `"UNAUTHORIZED"`):
- Map bekannte Codes auf deutsche Texte:
  - `UNAUTHORIZED` → "Bitte melde dich an, um fortzufahren"
  - `FORBIDDEN` → "Du hast keine Berechtigung für diese Aktion"
  - `NOT_FOUND` → "Diese Ressource wurde nicht gefunden"
  - `RATE_LIMITED` → "Zu viele Anfragen — bitte warte einen Moment"
  - `NETWORK_ERROR` → "Verbindung fehlgeschlagen — bist du online?"
  - Default → "Ein Fehler ist aufgetreten — bitte versuche es erneut"

### E. Sentry-Integration (light)

- `Sentry.captureException()` in ErrorBoundary + API-Client catch
- DSN-ENV: `VITE_SENTRY_DSN` (leer lassen wenn nicht genutzt)
- Keine eigene Backend-Sentry-Integration (out of scope)

## Implementation

```
src/
  components/ui/
    ErrorState.tsx           (NEU)
    RetryBanner.tsx          (NEU)
  pages/errors/
    NotFound.tsx             (NEU)
    ServerError.tsx          (NEU)
    Offline.tsx              (NEU)
  lib/
    errorMessages.ts         (NEU — code → humanText map)
    useOnlineStatus.ts       (NEU — navigator.onLine + Event-Listener)
  components/
    ErrorBoundary.tsx        (MODIFY — bessere Default-UI + Sentry)
  lib/
    api.ts                   (MODIFY — NetworkError throw, statt generic Error)
  router.tsx                 (MODIFY — catch-all Route + Offline-Route)
  AppShell.tsx               (MODIFY — useOnlineStatus → wenn offline, render OfflinePage)
```

## Acceptance

- [ ] `ErrorState` Component mit Tests (icon, title, description, retry-action, customizable)
- [ ] `NotFound` Page mit "Zurück zur Startseite"-Button
- [ ] `ServerError` Page mit "Erneut versuchen"-Button
- [ ] `Offline` Page mit "Online-Status prüfen"-Button
- [ ] `errorMessages.ts` mappt mindestens 10 API-Codes auf deutsche Texte
- [ ] `useOnlineStatus` Hook funktioniert (testbar mit jsdom)
- [ ] API-Client wirft typisierten `NetworkError` (extends `ApiError`)
- [ ] RetryBanner zeigt sich bei Network-Failure (mit 3s auto-retry)
- [ ] ErrorBoundary rendert `ErrorState` (statt default Error-Page)
- [ ] Router catch-all Route für 404
- [ ] AppShell zeigt OfflinePage wenn `navigator.onLine === false`
- [ ] Sentry.captureException in ErrorBoundary + API-Client (no-op wenn DSN leer)
- [ ] Tests: `ErrorState.test.tsx`, `errorMessages.test.ts`, `useOnlineStatus.test.ts`
- [ ] E2E-Test: `notFound.spec.ts` (Playwright optional)
- [ ] Typecheck, Lint, Tests grün
- [ ] Manual-Test: `curl https://wirtschaft-2-0.vercel.app/foo` → 200 mit 404-Page (SPA-Rewrite)
