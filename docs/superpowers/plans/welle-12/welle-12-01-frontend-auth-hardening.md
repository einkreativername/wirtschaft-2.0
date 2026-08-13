# Welle 12 Plan 01: Frontend-Auth-Hardening

> **Erstellt:** 2026-08-13
> **Status:** Plan
> **Geschätzt:** 0,5–1 Tag
> **Spec-driven:** Auth-Flow (Frontend) — siehe `apps/webapp/src/lib/auth-context.tsx`

## Ziel

Der Frontend-Auth-Flow ist fragil: B-1 (Session-Wegfall nach kurzer Zeit) wurde durch W12-2 (Login onboarded) wahrscheinlich behoben, aber die Robustheit fehlt. Ziel: proaktiver Token-Refresh + 401-Loop-Schutz, sodass der User nie mitten in einer Session ausgeloggt wird.

## Bug B-1: Symptom

Login → /discover, /search, /me ok → nach 2–3 Navigationen redirected zu /signin. API liefert weiter 200 (Refresh funktioniert serverseitig), aber Frontend holt keinen neuen Token.

## Vermutete Ursache

- `useEffect` in `auth-context.tsx` mit `[]` als dep-Array läuft nur beim Mount
- `handleUnauthorized` wird nur bei 401 getriggert — nicht proaktiv
- Token läuft nach 15min ab, Refresh-Token-Rotation funktioniert, aber Frontend reagiert nicht

## Tasks

### Task 1: Proaktiver Refresh-Interceptor
**Files:** `apps/webapp/src/lib/auth-context.tsx`

- [ ] `setInterval` registrieren, der alle 14 Minuten (1 min vor Access-Token-Expiry) `handleUnauthorized` aufruft
- [ ] Interval läuft nur, wenn `accessToken` gesetzt ist (kein User → kein Refresh)
- [ ] Interval wird bei Logout geclear
- [ ] Cleanup beim Unmount

### Task 2: 401-Loop-Schutz
**Files:** `apps/webapp/src/lib/api.ts`

- [ ] `ApiClient.request` hat aktuell nur 1 Retry nach Refresh
- [ ] Bei erneutem 401 nach Refresh: einmaliger Toast "Sitzung abgelaufen" + Logout (statt 401-Loop)
- [ ] `isRefreshing` Flag verhindert parallel Refresh-Requests (sonst feuern mehrere API-Calls gleichzeitig alle ihren Refresh)

### Task 3: Besseres User-Feedback
**Files:** `apps/webapp/src/lib/auth-context.tsx`

- [ ] Toast "Deine Sitzung ist abgelaufen, bitte melde dich erneut an" bei 401-Fail
- [ ] Toast ist einmalig pro Session, nicht pro 401-Call

## Verification

- [ ] Login → 14+ Minuten arbeiten → kein Session-Loss
- [ ] Cookie manuell löschen → nächster API-Call triggert 401 → Toast + Login-Page
- [ ] Mehrere parallele API-Calls bei expired Token → nur 1 Refresh, nicht N

## Out of Scope

- Token-Refresh-Token TTL verlängern (Welle 12 spec entscheidet das separat)
- Multi-Tab-Sync (localStorage-Event-Listener)
- Service-Worker-basierte Background-Refresh
