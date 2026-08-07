# WIRtschaft 2.0 — Issue-Backlog Addendum (2026-07-30, Post-Welle-Branding)

> **Plan-Refresh 2026-07-24:** Welle 4 + Welle 5 Pläne wurden auf Monorepo+Group-Architektur aktualisiert (Multi-Repo+Producer/Consumer-Profile war outdated). Pläne `welle-4/{01-05}*.md` und `welle-5/{01-06}*.md` jetzt aktuell, alte Versionen als `*.old.md` archiviert.
>
> **Addendum zum Haupt-Backlog.** Enthält alle offenen Issues nach MVP-Webapp-Implementation (Phases 1-6 + Welle 4 partial + Direct-Messages).

## Welle 4 (DSGVO + Production-Hardening)

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #4.1 | apps/webapp | ✅ CookieConsent (DSGVO) | `welle-4`, `priority:high` | — | **DONE** |
| #4.2 | apps/webapp | ✅ BetaBanner (env-toggleable) | `welle-4`, `priority:high` | — | **DONE** |
| #4.3 | apps/webapp | vite-imagetools (AVIF/WebP, responsive sizes) | `welle-4`, `priority:medium` | — | **DONE** (Commit `267d6895`) |
| #4.4 | apps/webapp | vite-imagetools config + sample image | `welle-4`, `priority:medium` | #4.3 | **DONE** (Commit `267d6895`) |
| #4.5 | apps/server | ✅ Push-Notification Subscription-Model (VAPID) | `welle-4`, `priority:low` | — | **DONE** |
| #4.6 | apps/webapp | ✅ Web-Push-Handler + 5 Notification-Typen | `welle-4`, `priority:low` | #4.5 | **DONE** |
| #4.7 | apps/webapp | ✅ pushsubscriptionchange-Handler + 410/404-Auto-Cleanup | `welle-4`, `priority:low` | #4.5 | **DONE** |

## Welle 5 (Cart + Checkout + Stripe + Orders + Group-Management)

> **Plan-Refresh 2026-07-24:** Pläne `welle-5-01..06` wurden auf Monorepo+Group-Architektur aktualisiert. 5-01+5-02 (Catalog + Map) sind DONE (MVP Phase 1+2). 5-03..06 (Search + Cart+Stripe + Orders+Kanban + Group-Management) sind TODO.

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #5.1 | apps/server | ✅ Orders-Schema (orders + order_items + payments + cart) | `welle-5`, `priority:high` | — | **DONE** (Plan 5-04) |
| #5.2 | apps/server | ✅ Cart-Endpoints (GET/POST/PATCH/DELETE /cart) | `welle-5`, `priority:high` | #5.1 | **DONE** (Plan 5-04) |
| #5.3 | apps/server | ✅ Stripe-PaymentIntents + Webhook-Handler (Idempotent) | `welle-5`, `priority:high` | #5.1 | **DONE** (Plan 5-04) |
| #5.4 | apps/webapp | ✅ Cart-Page + Cart-Drawer | `welle-5`, `priority:high` | #5.2 | **DONE** (Plan 5-04) |
| #5.5 | apps/webapp | ✅ Checkout-Flow (Multi-Step + StripePaymentElement) | `welle-5`, `priority:high` | #5.3 | **DONE** (Plan 5-04) |
| #5.6 | apps/webapp | ✅ Order-Confirmation-Page + Order-History + Order-Detail | `welle-5`, `priority:high` | #5.3 | **DONE** (Plan 5-04+5-05) |
| #5.7 | apps/webapp | ✅ Producer-Kanban (Drag-and-Drop mit @dnd-kit) | `welle-5`, `priority:high` | #5.3 | **DONE** (Plan 5-05) |
| #5.8 | apps/server | ✅ Search-Service (pg_trgm + ILIKE-Fallback) | `welle-5`, `priority:medium` | — | **DONE** (Plan 5-03) |
| #5.9 | apps/webapp | ✅ Search-Page + SearchInput + FilterPanel + Suggestions | `welle-5`, `priority:medium` | #5.8 | **DONE** (Plan 5-03) |
| #5.10 | apps/server | ✅ Pickup-Locations + Slots-Schema | `welle-5`, `priority:high` | — | **DONE** (Plan 5-06) |
| #5.11 | apps/server | ✅ Group-Stats-Service (Revenue, Top-Products, Customer-Count) | `welle-5`, `priority:medium` | #5.1 | **DONE** (Plan 5-06) |
| #5.12 | apps/webapp | ✅ Group-Dashboard (Stats + Charts) | `welle-5`, `priority:medium` | #5.11 | **DONE** (Plan 5-06) |
| #5.13 | apps/webapp | ✅ Group-Products-Management (CRUD + Form) | `welle-5`, `priority:high` | #5.10 | **DONE** (Plan 5-06) |
| #5.14 | apps/webapp | ✅ Group-Settings + Members + Invite + Pickup-Locations | `welle-5`, `priority:medium` | #5.10 | **DONE** (Plan 5-06) |

## Welle 6 (Admin + Public-Pages + Analytics)

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #6.1 | apps/server | ✅ Admin-Endpoints (stats, users, groups, verify) | `welle-6`, `priority:high` | — | **DONE** |
| #6.2 | apps/webapp | ✅ Admin-Dashboard (Overview, Users, Groups) | `welle-6`, `priority:high` | #6.1 | **DONE** |
| #6.3 | apps/webapp | ✅ Marketing-Landing (8 Sections + Beta-Signup) | `welle-6`, `priority:medium` | — | **DONE** |
| #6.4 | apps/webapp | ✅ Public-Info-Pages (Legal + About/Careers/Press/Blog/…) | `welle-6`, `priority:high` | — | **DONE** |
| #6.5 | apps/webapp | ✅ Municipal-Dashboard (Recharts + Mock-API) | `welle-6`, `priority:medium` | — | **DONE** |
| #6.6 | apps/webapp | Plausible-Analytics-Integration (DSGVO-friendly) | `welle-6`, `priority:medium` | — | TODO (partial: init exists) |

## Production-Hardening

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #P.1 | apps/webapp | ✅ Sentry-Error-Tracking (initSentry + captureException) | `prod-hardening`, `priority:high` | — | **DONE** |
| #P.2 | apps/server | ✅ Rate-Limiting auf /auth/* (express-rate-limit) | `prod-hardening`, `priority:high` | — | **DONE** |
| #P.3 | apps/server | ✅ CORS-Whitelist (env-basiert, kein *) | `prod-hardening`, `priority:high` | — | **DONE** |
| #P.4 | apps/server | ✅ Pino-File-Transport (Production-Logging) | `prod-hardening`, `priority:high` | — | **DONE** |
| #P.5 | apps/server | ✅ DB-Migration-Strategy (idempotent, db:migrate) | `prod-hardening`, `priority:high` | — | **DONE** |
| #P.6 | apps/server | ✅ Rate-Limit-Redis-Store (cluster-safe) | `prod-hardening`, `priority:medium` | #P.2 | **DONE** |
| #P.7 | apps/server | ✅ Helmet-CSP-Production-Policy (defaultSrc 'self', OpenFreeMap+Nominatim allowlist, frameAncestors 'none', upgradeInsecureRequests) | `prod-hardening`, `priority:high` | — | **DONE** |
| #P.8 | apps/webapp | ✅ MapTiler-Integration (kleinere maplibre-gl) | `prod-hardening`, `priority:medium` | — | **DONE** |
| #P.9 | apps/server | ✅ Health-Checks (Postgres + Redis + Liveness/Readiness-Probes) | `prod-hardening`, `priority:medium` | — | **DONE** |
| #P.10 | apps/server | ✅ Pino-Log-Rotation in Production (5d/30d) — verify | `prod-hardening`, `priority:low` | #P.4 | **DONE** |

## DevOps / CI/CD

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #D.1 | . | CI/CD mit GitHub Actions (wartet auf Sebi's PAT mit workflow-Scope) | `devops`, `priority:high` | — | BLOCKED |
| #D.2 | . | Staging-Environment auf Railway | `devops`, `priority:high` | #D.1 | TODO |
| #D.3 | apps/server | DB-Backup-Strategy (tägliche Snapshots) | `devops`, `priority:high` | #P.5 | **DONE** (Script scripts/db-backup.sh, 111 Zeilen) |
| #D.4 | apps/webapp | ✅ Bundle-Size-Check in CI (rollup-plugin-visualizer + size-limit, 11 Budgets) | `devops`, `priority:medium` | #D.1 | **DONE** (2026-08-06) |
| #D.5 | apps/webapp | Lighthouse-CI in Pipeline | `devops`, `priority:medium` | #D.1 | TODO |

## Direct-Messaging (Welle 4 Teil 2) — ✅ DONE (Commit `53babcc1`)

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #DM.1 | apps/server | ✅ Messages-Schema (threads + messages + DB-Trigger für last_message) | `welle-4-dm`, `priority:medium` | — | **DONE** |
| #DM.2 | apps/server | ✅ Messages-Endpoints (5 Routes: threads, messages, read, delete) | `welle-4-dm`, `priority:medium` | #DM.1 | **DONE** |
| #DM.3 | apps/webapp | Messages-Page + Thread-View (Polling-basiert) | `welle-4-dm`, `priority:medium` | #DM.2 | TODO (Welle 6) |
| #DM.4 | apps/webapp | WebSocket-Integration (Socket.io) für Realtime-Messages | `welle-4-dm`, `priority:medium` | #DM.2 | TODO (Welle 6) |

## Stats (post Welle-7/8/9/10/11 Planung, 2026-08-06, post-Merge 2026-08-06)

- **Total Issues**: 77
- **DONE**: 71 (Welle 4 vite-imagetools + Welle 5+6 + Welle 7 komplett + **Welle 8 komplett: #8-1 Messages-UI, #8-2 Notification-Center, #8-3 Invite-Awards, #8-4 Social-Sharing** + Welle 9 #9-1 Redis-Caching, **#9-2 DB-Read-Replicas (db/dbRead + hasReadReplica)**, #9-3 WebSocket-Realtime, #9-5 Lighthouse-Audit + Welle 10 User-Administration + Dorflife-Branding + DevOps #D.3 + **Welle 11 komplett: #11-1 Edge-Node-Health, #11-2 Pilot-Region-Notifications, #11-3 Audit-Log-Search, #11-4 Email-Templates, #11-5 Newsletter-Subscribe, #11-6 Plausible-Custom-Events, #11-7 Favorites-Notifications, #11-8 Review-Helpful, #11-9 Producer-Activity-Feed** + **DevOps #D-4 Bundle-Check (rollup-plugin-visualizer + size-limit, 11 Budgets alle grün)** + **Branding #B-11 Print-Assets (Roll-up 85×200cm, Sticker 10×10cm full-color + mono, Tote-Bag 35×40cm Pattern)** + **Branding #B-12 Public-Municipal-48h-Status (Server endpoint /public/regions + Webapp /dorflife/regions Trust-Page)** + **Test-Triage: adminNewsletterRouter-Mount-Bug behoben (18 → 5 pre-existing Test-Failures, 13 gefixt)** + **Multi-Role-Support (Migration 0027: users.roles array, JWT roles+role, requireRole Multi-Role-aware, Sebi = [ADMIN,CONSUMER,PRODUCER,MUNICIPAL])**)
- **TODO**: 2 (DevOps #D-2 Staging + #D-5 Lighthouse-CI)
- **BLOCKED**: 2 (#D-1 CI/CD PAT + #6-6 Plausible DSGVO)

## Welle 8 Plan-Files (2026-08-06, neu)

| Plan-File | Aufwand | Inhalt |
|---|---|---|
| welle-8-01-messages-ui.md | 1d | ThreadList + ThreadView + 10s Polling |
| welle-8-02-notification-center.md | 1d | Bell + Dropdown + 30s Polling |
| welle-8-03-invite-awards.md | 0.5d | Referral-Code + 5€ Credits für Referee + Referrer |
| welle-8-04-social-sharing.md | 0.5d | WhatsApp + Email + Copy + Native-Share |

## Welle 7 (Commerce-Features missing from MVP)

> Neue Pläne: `welle-7-01..05.md`
> Alte Welle-7-Pläne (`welle-7-01-phase-a-users.md` etc.) sind **outdated** — betrafen DB-Migration von wirtschaft 1.0 (Prisma), nicht mehr relevant.

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #7.1 | apps/server+webapp | User-Profile bearbeiten + Avatar-Upload | `welle-7`, `priority:medium` | — | **DONE** (Commit `e6f5dab8`, Bio + Avatar via /users/me PATCH) |
| #7.2 | apps/server+webapp | Produkt-Bewertungen (Reviews + Rating-Aggregate) | `welle-7`, `priority:medium` | — | **DONE** (Commit `e6f5dab8`, reviewService + ReviewsSection + product_ratings view) |
| #7.3 | apps/server+webapp | Favoriten / Wunschliste (Groups + Products) | `welle-7`, `priority:low` | — | **DONE** (Commit `e6f5dab8`, favoriteService + FavoritesPage + FavoriteToggle) |
| #7.4 | apps/server+webapp | Order-Status-History + Timeline-Verbesserung | `welle-7`, `priority:low` | — | **DONE** (Commit `e6f5dab8`, order_status_history-Tabelle + Timeline in OrderDetailPage) |
| #7.5 | apps/server | Email-Benachrichtigungen (Resend + Templates) | `welle-7`, `priority:medium` | — | **DONE** (Commit `e6f5dab8`, emailService + Resend-Provider + 4 Order-Trigger; Producer-URL in Commit `ad8e9094` gefixt) |

## Welle 8 (Social + Messaging + Engagement)

> Neue Pläne: `welle-8-01..04.md`

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #8.1 | apps/webapp | ✅ Messages-UI (Thread-Liste + Chat-View, Polling 10s) | `welle-8`, `priority:medium` | #DM.2 | **DONE** (Commit `a8ce562e`) |
| #8.2 | apps/webapp | ✅ In-App-Notification-Center (Bell-Icon + Liste) | `welle-8`, `priority:medium` | — | **DONE** (Commit `291f62bc`) |
| #8.3 | apps/server+webapp | ✅ Invite-Awards (Referral-Codes + Bonus) | `welle-8`, `priority:low` | — | **DONE** (Commit `865d0dc3`) |
| #8.4 | apps/webapp | ✅ Social Sharing (WhatsApp, Email Share-Buttons) | `welle-8`, `priority:low` | — | **DONE** (Commit `cdd0780d`) |

## Welle 9 (Scale + Performance)

> Pläne: `welle-9-00-overview.md` (Sub-Plan-Files 9-04 + 9-05 fehlen noch — TODO)

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #9.1 | apps/server | ✅ Redis-Caching (Discover, Search, Stats) | `welle-9`, `priority:medium` | — | **DONE** (Commit `0ac50592`) |
| #9.2 | apps/server | ✅ DB-Read-Replicas (db/dbRead + hasReadReplica, 3 Read-Heavy-Services migriert) | `welle-9`, `priority:low` | — | **DONE** (2026-08-06, PR #16) |
| #9.3 | apps/server | ✅ WebSocket-RealTime (Socket.io) | `welle-9`, `priority:medium` | — | **DONE** (Commit `4a6e5181`) |
| #9.4 | apps/webapp | ✅ Lighthouse-Audit + PWA-Optimierung | `welle-9`, `priority:medium` | — | **DONE** (Commit `6104c034`, PR #3 MERGED) |

## Reihenfolge-Empfehlung (post Welle-6-DONE, 2026-07-24)

1. ~~Quick-Wins #P.6/#P.9~~ **DONE**
2. ~~Welle 5 Cart+Stripe+Orders+Search+Group-Mgmt~~ **DONE**
3. ~~Welle 4 Push-Notifications #4.5-#4.7~~ **DONE**
4. ~~Welle 6 Admin+Public+Marketing~~ **DONE** (Commit `355e39b0`)
5. **Welle 7 MVP-Features** (#7.2 Reviews → #7.3 Favorites → #7.1 Profile → #7.4 Timeline → #7.5 Email) — 3-5 Tage
6. **Welle 8 Social** (#8.1 Messages → #8.2 Notifications → #8.3/8.4) — 2-3 Tage
7. **DevOps parallel**: #D.1 (CI/CD) sobald PAT da
8. **Welle 9 Scale**: #9.1 Caching → #9.3 WebSocket → #9.4 Lighthouse — 2-3 Tage

## Welle Branding (V1 → V2 Pivot: Digital Dorflife)

> **2026-07-30:** Brand-Identity aus 3 PDFs (`Digital_Dorflife_OS.pdf`,
> `Digital_Dorflife_OS (3).pdf`, `Digital_Dorflife_Blueprint.pdf`)
> abgeleitet. Komplette Brand-Suite: Logo, Wordmark, Hero-Layout,
> Pixel-Art-Tokens, 6 neue Dorflife-Landing-Sections, Brand-Guidelines,
> Social-Media-Visuals, Chatbot-Personality.

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #B.1 | apps/webapp | ✅ DorflifeLogo-Component (Mark, Wordmark, Hero) | `welle-branding`, `priority:high` | — | **DONE** (Commit `db129a16`) |
| #B.2 | apps/webapp | ✅ Dorflife-Pixel-Art-Favicon (auto-swap on brand) | `welle-branding`, `priority:high` | — | **DONE** (Commit `db129a16`) |
| #B.3 | apps/webapp | ✅ BrandToggle-Dropdown (3 Brands) | `welle-branding`, `priority:high` | — | **DONE** (Commit `db129a16`) |
| #B.4 | apps/webapp | ✅ AppShell brand-aware Logo (MutationObserver) | `welle-branding`, `priority:high` | #B.1 | **DONE** (Commit `db129a16`) |
| #B.5 | apps/webapp | ✅ Dorflife-Landing-Page (6 Sections: Hero, Problem, Layers, Principles, Agents, Transition) | `welle-branding`, `priority:high` | #B.1 | **DONE** (Commit `db129a16`) |
| #B.6 | apps/webapp | ✅ Dorflife-Content (DE/EN) — 4 Layers, 4 Principles, 7 Agents, Pivot-Story | `welle-branding`, `priority:high` | — | **DONE** (Commit `db129a16`) |
| #B.7 | apps/webapp | ✅ Dorflife-Pixel-Art-Helper-CSS (.pixel-border, .pixel-grid, .mycelium-pulse, .edge-server-glow) | `welle-branding`, `priority:high` | — | **DONE** (Commit `db129a16`) |
| #B.8 | docs/brand | ✅ Dorflife-Brand-Guidelines (Voice, Vocabulary, Color-WCAG, Chatbot-Persona) | `welle-branding`, `priority:medium` | — | **DONE** (Commit `db129a16`) |
| #B.9 | apps/webapp | ✅ Social-Media-Visuals (OpenGraph, Logo-Square, Architecture) | `welle-branding`, `priority:low` | — | **DONE** (Commit `db129a16`) |
| #B.10 | apps/webapp | OpenGraph-Meta-Tag-Update bei Brand-Wechsel | `welle-branding`, `priority:low` | #B.1 | TODO |
| #B.11 | apps/webapp | ✅ Print-/Merch-Assets (Roll-up 85×200cm, Sticker 10×10cm full-color + mono, Tote-Bag 35×40cm Pattern) | `welle-branding`, `priority:low` | #B.1 | **DONE** (2026-08-06, PR #17) |
| #B.12 | apps/server+webapp | ✅ Dorflife-Municipal-Public-Status (Server endpoint /public/regions + Webapp /dorflife/regions Trust-Page) | `welle-branding`, `priority:medium` | — | **DONE** (2026-08-06, PR #15) |

## Issue-File-Pattern

```markdown
## Issue: <Title>

**Repo**: apps/server | apps/webapp | packages/shared
**Labels**: welle-N, priority:high|medium|low
**Depends-On**: #X, #Y
**Estimated**: Xh | Xd

### Description
<Problem-Statement, 2-3 sentences>

### Acceptance Criteria
- [ ] Kriterium 1
- [ ] Kriterium 2

### Implementation Notes
- Stack: TypeScript, ESM, Drizzle, Express
- Tests: TDD-Pattern (RED-GREEN-REFACTOR-COMMIT)
- Quality-Gates: pnpm test, lint, typecheck, build

### Plan-Reference
docs/superpowers/plans/welle-N/...
```

Jeder Issue soll auf einen existierenden Plan-File verweisen wo möglich.
