# W13-4 — Onboarding-Polish + Demo-Mode

> **Status:** Draft
> **Aufwand:** 1d
> **Spec:** `docs/superpowers/specs/welle-13.md` (AD-13.2)

## Goal

(1) Onboarding-Wizard polieren — neue User landen nicht in einem 5-Schritte-Formular ohne Kontext. (2) **Demo-Mode** ermöglicht 1-Click-Login als Demo-User — Kollegen sehen die Plattform in 5 Sekunden, ohne Account-Setup.

## Scope

### A. Onboarding-Polish

Bestehende `OnboardingWizard` reviewen:
- Welcome-Screen mit Brand-Mark + Mission-Statement (1 Satz: "Verbinde dich mit regionalen Erzeugern")
- Step-Transitions smoother (motion-spring statt fade)
- Progress-Bar (Schritt 2/5) visuell prominenter
- "Überspringen"-Button auf optionalen Schritten
- "Demo-Daten laden"-Button auf finalem Schritt (siehe B.)
- Empty-Group-State auf Schritt 3 (Producer-Rolle) mit Hinweis "Du kannst auch Consumer bleiben"

### B. Demo-Mode (Kernfeature)

#### Server-Side

| Datei | Zweck |
|---|---|
| `apps/server/src/modules/auth/demoService.ts` | `createOrGetDemoUser()` — idempotent, 1 Demo-User pro Server |
| `apps/server/src/routes/auth.ts` (modify) | `POST /api/auth/demo-login` — nur aktiv wenn `process.env.DEMO_MODE === '1'` |
| `apps/server/src/lib/auth.ts` (modify) | Issue JWT für Demo-User wie bei normalem Login |
| `apps/server/scripts/seed-demo-user.ts` | Idempotentes Seed-Script (legt Demo-User + Demo-Daten an) |

**Demo-User:**
- `email: 'demo@wirtschaft.local'`
- `firstName: 'Demo'`, `lastName: 'Nutzer'`
- `role: 'CONSUMER'`
- `roles: ['CONSUMER', 'PRODUCER', 'ADMIN', 'MUNICIPAL']` (Multi-Role für Demo aller Perspektiven)
- `onboarded: true`
- Hat Konstanz-Sample-Groups gemembership
- Hat 2 Favoriten, 1 Bestellung (Dummy-Data)

**Security:**
- Endpoint nur aktiv wenn `DEMO_MODE=1` ENV → 404 sonst
- Rate-Limit: 1 Request/Minute/IP
- Audit-Log-Eintrag: `demo_login` mit IP + Timestamp
- Runbook dokumentiert OFF-Schalten vor Real-Launch

#### Frontend-Side

| Datei | Zweck |
|---|---|
| `apps/webapp/src/lib/demo-mode.ts` | `isDemoMode()` check `VITE_DEMO_MODE === 'true'` |
| `apps/webapp/src/components/auth/DemoLoginButton.tsx` | Großer "Demo-Mode starten"-Button auf /signin |
| `apps/webapp/src/components/layout/DemoModeBanner.tsx` | Gelber Top-Banner "Demo-Mode aktiv — alle Daten sind Beispieldaten" |
| `apps/webapp/src/pages/auth/SignIn.tsx` (modify) | DemoLoginButton einblenden wenn Demo-Mode |
| `apps/webapp/src/components/layout/AppShell.tsx` (modify) | DemoModeBanner einblenden wenn User === Demo-User |

**Demo-Login-Flow:**
1. Kollege öffnet `https://wirtschaft-2-0.vercel.app/signin`
2. Sieht großen "Demo starten"-Button (statt nur Email/Passwort-Form)
3. Klick → POST /api/auth/demo-login → JWT in Cookie + State
4. Redirect → /discover (oder / wenn onboarded)
5. Top-Banner "Demo-Mode aktiv" sichtbar

#### ENV-Setup

Vercel:
- `VITE_DEMO_MODE=true` (Production) — Feature-Flag
- `VITE_DEMO_MODE=true` (Preview) — für Test-Deploys

Railway:
- `DEMO_MODE=1` (Production) — schaltet Backend-Endpoint frei
- `SEED_DEMO_DATA=1` (Production) — füllt Demo-User mit Konstanz-Daten

### C. Konstanz-Sample-Data (exists schon, reuse)

Bestehende `scripts/seed-konstanz.ts` (in Welle 6 erstellt) liefert:
- 8 Producer-Groups in Konstanz-Region
- 30+ Produkte (Obst, Gemüse, Brot, Käse, ...)
- 5 Pickup-Locations
- Reviews + Ratings
- 1 Audit-User pro Rolle

Für Demo-Mode re-use: Demo-User wird zusätzlich zu diesen erstellt.

## Implementation

```
apps/server/src/
  modules/auth/
    demoService.ts                      (NEU)
    authRouter.ts                       (MODIFY — POST /auth/demo-login)
  scripts/
    seed-demo-user.ts                   (NEU)
  routes/auth.ts                        (MODIFY — Demo-Login-Route)
apps/webapp/src/
  lib/
    demo-mode.ts                        (NEU)
    auth-context.tsx                    (MODIFY — detect Demo-User)
  components/
    auth/DemoLoginButton.tsx            (NEU)
    layout/DemoModeBanner.tsx           (NEU)
    layout/AppShell.tsx                 (MODIFY)
  pages/auth/SignIn.tsx                 (MODIFY)
apps/webapp/src/components/onboarding/
  OnboardingWizard.tsx                  (MODIFY — Polish)
scripts/
  deploy-demo-mode.sh                   (NEU — setzt ENVs auf Vercel + Railway)
```

## Acceptance

### Onboarding-Polish
- [ ] Welcome-Screen mit Brand-Mark und Mission-Statement
- [ ] Progress-Bar visuell prominenter
- [ ] "Überspringen"-Button auf optionalen Schritten
- [ ] "Demo-Daten laden"-Button auf finalem Schritt
- [ ] Smooth Transitions (motion-spring statt fade)
- [ ] Reduced-Motion respektiert (A11y)

### Demo-Mode
- [ ] `demoService.createOrGetDemoUser()` idempotent (1 User pro Server-Instance)
- [ ] `POST /api/auth/demo-login` aktiv nur wenn `DEMO_MODE=1`, sonst 404
- [ ] Demo-User hat Multi-Roles (CONSUMER/PRODUCER/ADMIN/MUNICIPAL) für Showcase
- [ ] Demo-User ist onboarded + hat Konstanz-Group-Memberships
- [ ] Demo-Login gibt JWT wie normaler Login (kein Sonder-Token)
- [ ] Rate-Limit: 1/Minute/IP auf /api/auth/demo-login
- [ ] Audit-Log: `demo_login` Action mit IP+Timestamp
- [ ] Frontend `isDemoMode()` check korrekt (default false)
- [ ] `DemoLoginButton` prominent auf /signin (wenn isDemoMode)
- [ ] `DemoModeBanner` sichtbar wenn eingeloggt als Demo-User
- [ ] Banner ist dismissable (per sessionStorage)
- [ ] ENV-Setup: Vercel + Railway haben die richtigen Flags
- [ ] Runbook: `docs/operations/demo-mode.md` mit OFF-Anleitung

### Tests
- [ ] `demoService.test.ts` (idempotent, JWT issue, Rate-Limit)
- [ ] `authRouter.test.ts` (Demo-Login 200 wenn DEMO_MODE=1, 404 sonst)
- [ ] `DemoLoginButton.test.tsx` (rendert wenn isDemoMode, ruft onLogin)
- [ ] `DemoModeBanner.test.tsx` (sichtbar wenn Demo-User, dismissable)
- [ ] Manual-Test: kompletter Demo-Flow im Browser

### Operational
- [ ] `scripts/deploy-demo-mode.sh` setzt ENV auf Vercel + Railway
- [ ] Vercel-Redeploy nach ENV-Update triggert automatisch
- [ ] Railway-Redeploy nach ENV-Update triggert automatisch
- [ ] URL-Funktion: https://wirtschaft-2-0.vercel.app/signin → Demo-Button → /discover mit allen Features

## Open Questions

- Soll Demo-Mode auf Vercel-Preview-Deployments auch aktiv sein? → **fix:** yes, VITE_DEMO_MODE=true in Preview+Production
- Was wenn Demo-User geändert wird (z.B. neue Rolle)? → **fix:** idempotentes Seed, Migration-Logic
- Demo-Banner dauerhaft sichtbar oder auto-hide nach 5s? → **fix:** sichtbar bis dismissed, dann sessionStorage
- Multi-Demo-User (parallel Sessions)? → **fix:** nein, 1 User für alle (vermeidet DB-Bloat)
