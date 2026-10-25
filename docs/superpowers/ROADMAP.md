# WIRtschaft 2.0 — Master-Roadmap

> **Stand:** 2026-08-25
> **Zweck:** Single-Source-of-Truth für alle offenen + geplanten Implementierungen
> **Spec-driven:** Wellen + ADRs sind autoritativ, dieser Index verlinkt

## Wellen-Übersicht

| Welle | Name | Status | Spec | Plans |
|---|---|---|---|---|
| W0 | Setup | ✅ done | — | `welle-0/` |
| W1 | Foundation (DB, Auth, Crypto, Workers) | ✅ done | — | `welle-1/` |
| W2 | Domain-Module (User, Catalog, Order, …) | ✅ done | — | `welle-2/` |
| W3 | Realtime (Socket, Workers, Events) | ✅ done | — | `welle-3/` |
| W4 | Frontend-Bootstrap (Vite, PWA, Push) | ✅ done | — | `welle-4/` |
| W5 | Catalog/Discover/Map/Search/Cart/Orders | ✅ done | — | `welle-5/` |
| W6 | Admin + Marketing + Municipal | ✅ done | — | `welle-6/` |
| W7 | Profile/Reviews/Favorites | ✅ done | — | `welle-7/` |
| W8 | Messages/Notifications/Social | ✅ done | — | `welle-8/` |
| W9 | DB Read/Write-Split + Lighthouse | 🟡 partial | — | `welle-9/` |
| W10 | Digital Dorflife User-Administration | ✅ done (retro) | — | `welle-10/` |
| W11 | Operations + Email + Engagement | 🟡 7/9 done | `specs/welle-11/README.md` | `welle-11/` |
| W12 | Pre-Hardening | ✅ 11/12 done | — | `welle-12/` |
| **W13** | **Demo-Readiness** | 🟢 0/6 done | `specs/welle-13.md` | `welle-13/` (NEU) |
| W14 | Production-Hardening | ⏳ nicht geplant | — | — |

## Aktuell offene Items (geordnet nach Priorität)

### 🔴 Critical-Path für Demo

| Item | Welle | Plan | Aufwand | Owner |
|---|---|---|---|---|
| W12-14 abschließen (Tests + Commit + Re-Deploy) | W12 | `welle-12-14-header-makeover.md` | 30min | Mavis (mit Sebi-Approval) |
| W11-5 Newsletter-Subscribe | W11 | `welle-11-05-newsletter-subscribe.md` | 0.5d | Mavis (TDD) |
| W11-4 Email-Templates (MJML) | W11 | `welle-11-04-email-templates-mjml.md` | 1.5d | Mavis (TDD) |
| W13-1 Error-Pages | W13 | `welle-13-01-error-pages.md` | 0.5d | Mavis |
| W13-4 Onboarding + Demo-Mode | W13 | `welle-13-04-onboarding-demo.md` | 1d | Mavis |

### 🟠 High-Value

| Item | Welle | Plan | Aufwand | Owner |
|---|---|---|---|---|
| W13-2 Loading-Skeletons | W13 | `welle-13-02-loading-skeletons.md` | 0.5d | Mavis |
| W13-3 Empty-States | W13 | `welle-13-03-empty-states.md` | 0.5d | Mavis |
| W12-11 Browser-Audit | W12 | siehe W12-00-Overview | 30min | **Sebi** |
| W9-5 Lighthouse-Audit | W9 | `welle-9-05-lighthouse.md` | 0.5d | Mavis (in W13-5 integriert) |

### 🟡 Nice-to-Have

| Item | Welle | Plan | Aufwand | Owner |
|---|---|---|---|---|
| W13-5 Performance-Pass (Code-Splitting, Web-Vitals) | W13 | `welle-13-05-performance.md` | 1d | Mavis |
| W13-6 A11y-Pass (axe-core, Keyboard) | W13 | `welle-13-06-browser-audit-nachzug.md` | 0.5d | Mavis |

## Reihenfolge-Empfehlung (Demo-Launch)

**Phase 1: Demo-Lauffähig (heute Abend / morgen)**

1. ✅ Webapp deployed (done, 2026-08-19)
2. ⏳ W12-14 abschließen → Vercel-Redeploy
3. ⏳ Railway-Backend deployen (manuell, ~10 Min, siehe `docs/operations/deploy-demo.md`)
4. ⏳ VITE_API_BASE auf Railway-URL updaten → Webapp-Redeploy
5. ⏳ Browser-Test (W12-11) — Sebi-Side, 30 Min

**Phase 2: Polish (Woche 1 nach Demo)**

6. W13-1 Error-Pages
7. W13-2 Loading-Skeletons
8. W13-3 Empty-States
9. W11-5 Newsletter-Subscribe
10. W11-4 Email-Templates (MJML)

**Phase 3: Hardening (Woche 2-3)**

11. W13-4 Onboarding + Demo-Mode
12. W13-5 Performance-Pass
13. W13-6 A11y-Pass
14. W14 Production-Hardening (Sentry, Health-UI, Runbook, …)

## Demo-Showcase-URL

`https://wirtschaft-2-0.vercel.app`

**Was Kollegen sehen (Stand 2026-08-25, ohne Backend):**
- ✅ Landing-Page mit Marketing, Beta-Banner
- ✅ Statische Pages (About, Careers, Press, Legal, Blog, Status)
- ❌ Login/Signup (API nicht erreichbar, "Failed to fetch")
- ❌ Discover/Karte (API nicht erreichbar)
- ❌ Produkt-Details (API nicht erreichbar)

**Mit Backend (nach Phase 1 abgeschlossen):**
- ✅ Alles oben
- ✅ Login (audit-consumer/producer/admin/muni@wirtschaft.local, `Test1234!`)
- ✅ Discover mit Konstanz-Sample-Data
- ✅ Karte mit Pins
- ✅ Produkt-Details, Reviews, Favorites
- ✅ Cart, Checkout, Orders
- ✅ Group-Dashboard, Producer-Kanban
- ✅ Admin-Dashboard
- ❌ Stripe-Checkout (kein API-Key in Demo)
- ❌ Push-Notifications (kein VAPID-Key)
- ❌ Welcome-Email (kommt mit W11-4)

## Critical-Path-Decisions (offen)

| Frage | Optionen | Empfehlung |
|---|---|---|
| W11-4 vor oder nach W11-5? | Sequenziell: 5 → 4 (Newsletter-Infrastructure zuerst) | **5 zuerst** (Plan bestätigt das) |
| W13-4 Demo-Mode Security? | 1 User shared vs. Session-isolated | **1 User shared** (simpel, idempotent, rate-limited) |
| W14 vor W13-5? | Production-Hardening vor Performance | **W13 zuerst, W14 nach Demo-Launch** (Demo > Hardening) |
| Reale User nach Demo? | Sofort oder nach W14? | **W14 vor Real-User** (Sentry + Healthcheck + Runbook kritisch) |

## Quick-Reference: Häufige Commands

| Was | Command |
|---|---|
| Webapp neu deployen (mit ENV-Update) | `cd apps/webapp && ./scripts/redeploy-webapp.sh <new-api-url>` |
| Webapp Build + Deploy (ohne ENV-Update) | `cd apps/webapp && pnpm build && rm -rf .vercel/output && vercel build --prod --yes && vercel deploy --prebuilt --prod --yes` |
| Server auf Railway neu deployen | `railway up` (oder via Dashboard "Deploy") |
| Tests laufen lassen | `cd apps/webapp && pnpm test` (oder `cd apps/server && pnpm test`) |
| Typecheck | `cd apps/webapp && pnpm typecheck` |
| Lint | `cd apps/webapp && pnpm lint` |
| DB-Migrations anwenden | `cd apps/server && pnpm db:migrate` |
| Seed-Daten (Konstanz) | `cd apps/server && npx tsx scripts/seed-konstanz.ts` |
| Test-User anlegen | `cd apps/server && npx tsx scripts/seed-test-roles.ts` |

## ADR-Index

| ADR | Titel | Status |
|---|---|---|
| 0001 | Greenfield vs Strangler | ✅ approved |
| 0002 | Multi-Repo vs Monorepo (Rev1: Monorepo) | ✅ approved |
| 0003 | Team-Size | ✅ approved |
| 0004 | Municipal-Role | ✅ approved |
| 0005 | AI-OptIn-Fields | ✅ approved |
| 0006 | Push-Notifications im MVP | ✅ approved |
| 0007 | Domain-Strategy (Groups) | ✅ approved |
| 0008 | MVP-Scope | ✅ approved |
| 0009 | Test-Coverage-Targets | ✅ approved |
| 0010 | Data-Migration-Strategy | ✅ approved |

Offene AD-Drafts (in Welle 13 zu formalisieren):
- **AD-13.1**: Skeleton/Empty-State-Component-Pattern
- **AD-13.2**: Demo-Mode als ENV-gesteuerter Auth-Pfad
- **AD-13.3**: Performance via Code-Splitting statt Bundle-Hacks
