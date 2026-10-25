# Welle 13 Spec — Demo-Readiness

> **Status:** Draft
> **Erstellt:** 2026-08-25
> **Spec-driven:** Spec zuerst, dann Implementation
> **Geschätzt:** 2.5–3.5 Tage (4 kritische + 1 optionale Sub-Plans)

## Kontext

Welle 12 schließt die UI/API-Hardening ab. Welle 11 hat Operations und Email-Engagement geliefert. Was fehlt für den **externen Demo-Use-Case** (Colleague-Showcase) ist die Polish-Schicht: Error-Handling, Loading-States, Empty-States, Performance.

Ohne diese Polish-Schicht:
- 1 API-Fehler während Demo → blanker Screen / kaputtes UI → Glaubwürdigkeit weg
- 1 langsamer Query → 2-3 Sekunden nichts → "ist das kaputt?"
- 1 leerer Bereich (frischer User, keine Bestellungen) → wirkt unfertig
- Onboarding zu lang → Kollege wartet 30s

## Ziel

Die Plattform fühlt sich für einen Kollegen, der zum ersten Mal draufschaut, **production-ready** an:
- Keine blanken Screens, keine "Failed to fetch" Toasts
- Klares Feedback bei JEDEM State (Loading, Empty, Error, Success)
- Demo-Mode ermöglicht 1-Click-Erlebnis ohne Account-Setup
- Lighthouse-Score ≥ 90 für die Landing-Page

## Sub-Plans

| # | Plan | Priorität | Aufwand | Status |
|---|------|-----------|---------|--------|
| **W13-1** | Error-Pages (404, 500, Network-Failure) | 🔴 critical | 0.5d | Draft |
| **W13-2** | Loading-Skeletons (6 Views) | 🟠 high | 0.5d | Draft |
| **W13-3** | Empty-States (6 Views) | 🟠 high | 0.5d | Draft |
| **W13-4** | Onboarding-Polish + Demo-Mode | 🔴 critical | 1d | Draft |
| W13-5 | Performance-Pass (Lighthouse 90+) | 🟡 medium | 1d | Draft |
| W13-6 | Browser-Audit-Pass 4 (W12-11 Nachzug) | 🟢 nice | 0.5d | Draft |

**Reihenfolge der Umsetzung:** W13-1 → W13-2 → W13-3 → W13-4 → optional W13-5 → W13-6 nach Sebi-Side

## Architektur-Entscheidungen

### AD-13.1: Skeleton/Empty-State-Component-Pattern

**Problem:** Loading- und Empty-States brauchen konsistente UI, sonst 20 verschiedene Custom-Implementierungen.

**Entscheidung:** Generische Primitives in `components/ui/`:
- `<Skeleton>` — shadcn-Style (animated pulse + lines/blocks)
- `<EmptyState icon title description action?>` — zentrale Komponente

**Konsequenzen:**
- + Konsistentes Look-and-Feel
- + Lazy-Adoption pro View (alte Views zeigen weiterhin Loading-Spinner, bis refactored)
- - Initiales Setup der Component nötig

### AD-13.2: Demo-Mode als ENV-gesteuerter Auth-Pfad

**Problem:** Demo-Kollege hat keinen Account. Account-Setup kostet 30+ Sekunden (Email-Verifikation, Onboarding).

**Entscheidung:** Wenn `VITE_DEMO_MODE=true` (oder Railway-ENV `DEMO_MODE=1`):
- Login-Page zeigt zusätzlichen "Demo-Mode" CTA-Button
- Backend-Endpoint `POST /api/auth/demo-login` erstellt bei Bedarf Demo-User, gibt JWT zurück
- Frontend zeigt "Demo-Mode aktiv"-Banner (dismissible)
- Server-seitig: Seed-Script `seed-demo-user.ts` ist no-op, wenn User existiert

**Sicherheit:**
- Endpoint nur aktiv wenn `DEMO_MODE=1` → 404 sonst
- Demo-User hat `email='demo@wirtschaft.local'`, Passwort nicht nötig (Token direkt)
- Rate-Limit auf Demo-Login (1/Minute/IP)
- Banner macht klar, dass das Demo-Daten sind

**Konsequenzen:**
- + 1-Click-Demo-Erlebnis für Kollegen
- + Kollege sieht ALLE Features ohne Account-Setup
- - Wenn `DEMO_MODE` in Production bleibt → Security-Risk
- **Mitigation:** Runbook dokumentiert das OFF-Schalten vor Real-Launch

### AD-13.3: Performance via Code-Splitting statt Bundle-Hacks

**Problem:** `vendor-maplibre` ist 946 KB (47% des initialen JS). Wird nur auf `/discover` gebraucht.

**Entscheidung:** React.lazy() für die Map-basierten Routes:
- `MapView` (in `DiscoverPage`) → eigenes Chunk
- `GroupDashboard` mit Recharts → eigenes Chunk
- `MunicipalDashboard` mit Recharts → eigenes Chunk

**Konsequenzen:**
- + Landing-Page initial 50% schneller (kein Map-Bundle)
- + Recharts-Chunks nur bei Bedarf
- - 1 Extra-Round-Trip beim Route-Wechsel (akzeptabel, da Code-Split-Chunks < 100ms)

## Non-Goals

- Echte Sentry-Integration (Production-Hardening, separater Track)
- Multi-Language-Support (nur de+en, schon da)
- A11y-Audit auf WCAG-AAA (wir machen WCAG-AA, das reicht für Demo)
- Echte Performance-Optimierung (Service-Worker-Caching, CDN, ...) — Domain-Caching via PWA existiert bereits

## Acceptance (für Welle 13 gesamt)

- [ ] Kein blanker Screen bei API-Fehler (Error-Page oder Toast mit Action)
- [ ] Kein "weißer Fleck" während Loading (Skeleton oder Spinner überall)
- [ ] Kein leerer Bereich ohne Empty-State-Component
- [ ] Demo-Mode funktioniert (1-Click-Login als Demo-User)
- [ ] Lighthouse-Score ≥ 90 auf Landing-Page (Performance + A11y + Best Practices)
- [ ] Browser-Test (W12-11) abgeschlossen
- [ ] Typecheck, Lint, alle Tests grün
- [ ] Conventional-Commits pro Sub-Plan

## Dependencies

- Alle Welle 1-12 Features ✅ done
- W11-4 (Email-Templates) für Welcome-Email im Demo-Mode (optional)
- `VITE_DEMO_MODE=true` ENV wird auf Vercel + Railway gesetzt (analog zu `VITE_SHOW_BETA_BANNER`)

## Out-of-Scope-Begründung (was bewusst NICHT in Welle 13)

- Echte Performance-Optimierung (CDN, Edge-Caching, Image-Optimization-Provider) → **W14 Production-Hardening**
- Real-Municipal-Pilot-Onboarding → **W15**
- A11y-AA-Compliance-Audit → **W14** (mit axe-core)
- Secret-Rotation, Rate-Limit-Tuning → **W14**
