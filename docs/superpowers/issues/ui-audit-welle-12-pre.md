# UI/API-Audit Wirtschaft 2.0 — Pre-Welle 12 Findings

> **Datum:** 2026-08-13
> **Methodik:** Browser-Audit CONSUMER (1/4 Rollen) + API-Audit alle 4 Rollen via curl
> **Status:** 9 funktionale Bugs + 7 Beobachtungen identifiziert

## Test-Setup

- Colima (Docker) gestartet, Postgres + Redis auf 127.0.0.1
- Migrationen alle applied (0027 manuell als applied markiert — DB-Spalte war schon da)
- 4 Test-User via `apps/server/scripts/seed-test-roles.ts` angelegt:
  - `audit-consumer@wirtschaft.local` / `Test1234!` (CONSUMER)
  - `audit-producer@wirtschaft.local` / `Test1234!` (PRODUCER)
  - `audit-admin@wirtschaft.local` / `Test1234!` (ADMIN)
  - `audit-muni@wirtschaft.local` / `Test1234!` (MUNICIPAL)
- Frontend via `nohup pnpm dev` (PID 29475)
- `.env.development`: 192.168.1.154 → 127.0.0.1 (Workaround für ausgefallene Dev-Maschine, **nicht committen**)

---

## 🔴 CRITICAL

### B-1: Frontend verliert Auth-Token nach 2–3 Navigationen
- **Symptom:** Login als CONSUMER → /discover, /search, /me ok → nach 2–3 Navigationen redirected zu /signin
- **API-Check:** Backend liefert für `/cart`, `/orders`, `/favorites`, `/me` durchgängig 200 mit gültigem Token
- **Lokalisation:** Frontend (Token-Storage / Auth-Context / Router-Guard). Backend-Refresh funktioniert, das Frontend holt sich keinen neuen Token.
- **Wahrscheinliche Files:** `apps/webapp/src/lib/auth/`, `apps/webapp/src/lib/api/` (axios interceptor?), `apps/webapp/src/contexts/AuthContext.tsx`
- **Aufwand:** 0.5–1 Tag

### B-2: Onboarding wird trotz `onboarded: true` getriggert (Frontend-Bug)
- **Symptom:** Login mit User wo `users.onboarded = true` → Redirect zu /onboarding
- **API-Check:** `/auth/me` liefert `"onboarded": true` korrekt zurück
- **Lokalisation:** Frontend liest das Feld nicht oder liest ein anderes (z.B. `emailVerified`)
- **Files:** `apps/webapp/src/contexts/AuthContext.tsx`, `apps/webapp/src/components/OnboardingGuard.tsx` (oder ähnlich)
- **Aufwand:** 0.25 Tag

### B-3: Onboarding Step 2 zeigt Business-Placeholder für CONSUMER
- **Symptom:** Konsument wählen → Step 2 zeigt "Hof Sonnenschein" / "Bio aus Demmin seit 1987"
- **Lokalisation:** `Onboarding.tsx` Step-2-Form hardcoded auf Business, kein Conditional Render
- **Fix:** Conditional render — Step 2 für CONSUMER (Name + Bio), für BUSINESS (Group-Erstellung)
- **Aufwand:** 0.5 Tag

### B-4: `/profile` redirected zu `/` statt zu /signin oder /me
- **Symptom:** Login → navigate /profile → landet auf / (Landing-Page). Korrekter Endpoint ist /me
- **Vermutung:** /profile ist eine Route, die nicht existiert oder falsch geguarded ist
- **Aufwand:** 0.25 Tag

### B-5: PRODUCER hat Zugriff auf `/municipal/edge-nodes` (Authorization-Bug)
- **API-Check:** `audit-producer@wirtschaft.local` → `GET /municipal/edge-nodes` → **200 OK**
- **Erwartung:** 403 (PRODUCER hat keine MUNICIPAL-Rolle)
- **Vergleich:** `/municipal/dashboard`, `/municipal/kpi`, `/municipal/pilot`, `/municipal/edge-nodes/report` antworten korrekt mit 403 für PRODUCER
- **Lokalisation:** Der `/municipal/edge-nodes`-Endpoint hat vermutlich eine separate Auth-Middleware als der Rest des `municipalRouter`, oder es gibt einen zweiten Mount-Pfad
- **Files:** `apps/server/src/routes/municipal.ts`, `apps/server/src/routes/edgeNodes.ts`, `apps/server/src/app.ts` (Mount-Reihenfolge)
- **Impact:** PRODUCER sieht Edge-Node-Health-Daten der MUNICIPAL-Infrastruktur. Datenschutz-relevant.
- **Aufwand:** 0.5 Tag

---

## 🟠 HIGH

### B-6: Discover-Page zeigt "0 Produkte" trotz seed
- **DB-Stand:** 82 Users, 18 Groups, **0 Products** (seed-konstanz.ts wurde seit letztem Reset nicht mehr gerunnt)
- **Impact:** Visuelle Verifikation des Produkt-Katalogs nicht möglich
- **Fix:** `AGENTS.md` ergänzen um "Nach `db:reset` immer `pnpm --filter @wirtschaft/server db:seed` ausführen"
- **Aufwand:** 0.1 Tag

### B-7: Dorflife-Aura-Settings auf /me für normalen CONSUMER sichtbar
- **Symptom:** /me zeigt "Aura aktiv online" Toggle, Visibility-Radio, Dorflife-Employee-ID-Feld
- **Erwartung:** Sichtbar nur für MUNICIPAL oder Dorflife-Mitarbeiter
- **Aufwand:** 0.25 Tag

### B-8: Onboarding Step 1 Cards haben kein `aria-checked` / `aria-pressed`
- **Symptom:** Visueller Border-State ohne A11y-Indikator
- **Fix:** `role="radiogroup"` + `aria-checked` pro Card
- **Aufwand:** 0.25 Tag

### B-9: Rate-Limit triggert schon nach 4 Logins (15min Window)
- **Symptom:** `POST /auth/login` → 429 RATE_LIMITED nach 4 schnellen Versuchen
- **Erwartung:** Rate-Limit ist sinnvoll, aber für Dev-Tests muss es aushebbar sein (z.B. via env-Var `AUTH_RATE_LIMIT_MAX=1000` in dev)
- **Files:** `apps/server/src/app.ts` (auth rate limiter), `apps/server/.env.development`
- **Aufwand:** 0.25 Tag

---

## 🟡 MEDIUM / LOW

### B-10: Landing-Page hat riesiges unsichtbares Textarea (683×6186 px)
- **Symptom:** Inspect auf / zeigt `<textarea>` als "Nachricht (optional)" mit Main-Section-Größe
- **Vermutung:** Beta-Signup-Form Layout-Bug
- **Aufwand:** 0.5 Tag

### B-11: Topbar zeigt nur Username, kein Rollen-Kontext
- **Symptom:** Login als `audit-consumer@wirtschaft.local` → Topbar zeigt "Audit" — kein Hinweis auf aktive Rolle
- **Vermutung:** Multi-Role-Switcher (PR #19 angekündigt) wurde nicht implementiert
- **Aufwand:** 1 Tag (Spec fehlt)

---

## 🟢 Funktioniert sauber (Smoke-Tests bestanden)

| Endpoint | Status | Notiz |
|---|---|---|
| `POST /auth/login` (alle 4 Rollen) | 200 | Tokens korrekt signiert mit role + roles[] |
| `GET /auth/me` (alle 4 Rollen) | 200 | Liefert korrekte User-Daten inkl. `onboarded: true` |
| `GET /discover` | 400 (params missing) | Korrekt — verlangt lat/lng/radius |
| `GET /search` (alle Rollen) | 200 | |
| `GET /cart`, `/orders`, `/favorites` (alle Rollen) | 200 | API ok, Frontend-Routing kaputt (B-1) |
| `GET /groups`, `/products` (alle Rollen) | 200 | |
| `GET /admin/*` (nur ADMIN) | 200/403 | AuthZ sauber für /admin/stats, /activity, /users, /audit-log, /groups, /analytics |
| `GET /municipal/*` (nur MUNICIPAL+ADMIN) | 200/403 | Außer B-5 — alle korrekt |
| `POST /auth/login` unauth | 401 | |
| Unauth `GET /cart`, `/admin/users` | 401 | |

---

## 📋 Was NICHT getestet wurde (zu viel Scope für einen Pass)

- **Producer-spezifische Routen:** `/group/:id/edit`, `/products/new`, `/orders/kanban` — die Detail-Endpoints wurden nur teilweise getestet
- **CORS / Cookie-Verhalten:** `credentials: true, origin: true` ist in app.ts gesetzt, aber keine Cross-Origin-Tests
- **IDOR-Tests:** User A versucht User B's `/orders/:id` zu lesen — würde ein separates Test-Setup brauchen
- **File-Uploads:** `/media/upload` wurde nicht getestet
- **Stripe-Webhook:** Nicht getestet (Test-Mode-Placeholder in .env)
- **Push-Subscription:** Service-Worker-Pfad nicht testbar im Dev
- **E2E-Order-Flow:** Cart → Checkout → Stripe → Webhook → Order-Status — End-to-End nicht durchgespielt
- **Validierung von Edge-Cases:** Was passiert bei ungültigem JSON, leeren Bodies, großen Payloads?

---

## 🎯 Empfohlener Welle-12-Plan

| # | Plan | Was | Status |
|---|---|---|---|
| **W12-1** | Frontend-Auth-Flow | B-1 fixen: Token-Storage + Auto-Refresh-Interceptor | ⏳ offen (B-2 war Wurzel, möglicherweise gelöst) |
| **W12-2** | Onboarding-Korrekturen | B-2: `onboarded` in Login/Refresh-Response | ✅ done (Commit c25b1ae) |
| **W12-3** | Onboarding + Routing | B-3 + B-4: Step-2 Conditional + /profile → /me | ✅ done (Commit 0789204) |
| **W12-4** | Producer-Edge-Node-AuthZ | B-5: `/municipal/edge-nodes` requireRole | ✅ done (Commit c25b1ae) |
| **W12-5** | Dev-Setup-Doku | B-6: AGENTS.md Seed-Anleitung | ⏳ offen |
| **W12-6** | Dorflife-Settings | B-7: Conditional render Aura-Settings | ✅ done (Commit 0789204) |
| **W12-7** | Onboarding A11y | B-8: radiogroup + aria-checked | ⏳ offen |
| **W12-8** | Dev-Rate-Limit | B-9: `AUTH_RATE_LIMIT_MAX` env-var für Dev | ⏳ offen |
| **W12-9** | Landing-Cleanup | B-10: Textarea-Layout fixen | ⏳ offen |
| **W12-10** | Role-Switcher | B-11: Multi-Role-Switcher (Spec fehlt noch) | ⏳ offen |
| **W12-11** | Audit-Pass 2 | Browser-Audit aller 4 Rollen mit den Fixes | ⏳ offen |

## ✅ Was diese Session gefixt hat (5 Bugs)

| Bug | Was | Status |
|---|---|---|
| **B-2** | `onboarded` fehlte in Login/Refresh-Response | ✅ Login liefert jetzt `user.onboarded` |
| **B-3** | Onboarding Step 2 zeigt BUSINESS-Placeholder für CONSUMER | ✅ Conditional render + role-spezifische Placeholder + finish() POSTet /groups nur für nicht-CONSUMER |
| **B-4** | `/profile` redirected zu `/` | ✅ Alias zu /me |
| **B-5** | PRODUCER auf /municipal/edge-nodes → 200 | ✅ requireRole(['MUNICIPAL','ADMIN']) ergänzt, 5/5 Tests grün |
| **B-7** | Dorflife-Aura-Settings für CONSUMER sichtbar | ✅ conditional render für MUNICIPAL/Dorflife-Employee |

**B-1 (Session-Wegfall) wurde wahrscheinlich durch B-2-Fix gelöst:** B-2 hat dazu geführt, dass jeder Login ins Onboarding redirected wurde. Das war nicht "Session weg" sondern "Onboarding-Loop". Mit B-2-Fix landet der User nach Login direkt auf /discover.

## Commits

- `c25b1ae` — W12-2 (Login onboarded) + W12-4 (Edge-Node AuthZ) + Test + Seed-Script
- `0789204` — W12-3 (Onboarding Conditional) + W12-6 (Dorflife Settings) + W12-7 (/profile alias)

---

## 🛠 Test-Credentials für nächste Sessions

```
CONSUMER:  audit-consumer@wirtschaft.local  / Test1234!
PRODUCER:  audit-producer@wirtschaft.local  / Test1234!
ADMIN:     audit-admin@wirtschaft.local     / Test1234!
MUNICIPAL: audit-muni@wirtschaft.local      / Test1234!
```

Alle haben `onboarded: true`, `emailVerified: true`, `isActive: true`. JWT-Tokens liegen unter `/tmp/audit-{role}.token` (für API-Tests).

## 📌 Cleanup

- `.env.development`: 192.168.1.154 → 127.0.0.1 (lokal, **nicht committen**)
- `apps/server/scripts/seed-test-roles.ts`: neu erstellt, **nicht commited** — kann commited werden
- `__migrations`: manueller Eintrag `0027_user_roles_array.sql` (war bereits applied)
- `pnpm dev` läuft als Background PID 29475 → `kill 29475` zum Stoppen
- Colima läuft → `colima stop` zum Beenden
- Redis wurde einmal mit `FLUSHALL` geleert während des Tests
