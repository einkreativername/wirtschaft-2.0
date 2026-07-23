# WIRtschaft 2.0 — Issue-Backlog Addendum (2026-07-24, Post-Plan-Refresh)

> **Plan-Refresh 2026-07-24:** Welle 4 + Welle 5 Pläne wurden auf Monorepo+Group-Architektur aktualisiert (Multi-Repo+Producer/Consumer-Profile war outdated). Pläne `welle-4/{01-05}*.md` und `welle-5/{01-06}*.md` jetzt aktuell, alte Versionen als `*.old.md` archiviert.
>
> **Addendum zum Haupt-Backlog.** Enthält alle offenen Issues nach MVP-Webapp-Implementation (Phases 1-6 + Welle 4 partial + Direct-Messages).

## Welle 4 (DSGVO + Production-Hardening)

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #4.1 | apps/webapp | ✅ CookieConsent (DSGVO) | `welle-4`, `priority:high` | — | **DONE** |
| #4.2 | apps/webapp | ✅ BetaBanner (env-toggleable) | `welle-4`, `priority:high` | — | **DONE** |
| #4.3 | apps/webapp | vite-imagetools (AVIF/WebP, responsive sizes) | `welle-4`, `priority:medium` | — | TODO |
| #4.4 | apps/webapp | vite-imagetools config + sample image | `welle-4`, `priority:medium` | #4.3 | TODO |
| #4.5 | apps/server | Push-Notification Subscription-Model (VAPID) | `welle-4`, `priority:low` | — | TODO |
| #4.6 | apps/webapp | Web-Push-Handler + 5 Notification-Typen | `welle-4`, `priority:low` | #4.5 | TODO |
| #4.7 | apps/webapp | pushsubscriptionchange-Handler + 410/404-Auto-Cleanup | `welle-4`, `priority:low` | #4.5 | TODO |

## Welle 5 (Cart + Checkout + Stripe + Orders + Group-Management)

> **Plan-Refresh 2026-07-24:** Pläne `welle-5-01..06` wurden auf Monorepo+Group-Architektur aktualisiert. 5-01+5-02 (Catalog + Map) sind DONE (MVP Phase 1+2). 5-03..06 (Search + Cart+Stripe + Orders+Kanban + Group-Management) sind TODO.

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #5.1 | apps/server | Orders-Schema (orders + order_items + payments + cart) | `welle-5`, `priority:high` | — | TODO (Plan 5-04) |
| #5.2 | apps/server | Cart-Endpoints (GET/POST/PATCH/DELETE /cart) | `welle-5`, `priority:high` | #5.1 | TODO (Plan 5-04) |
| #5.3 | apps/server | Stripe-PaymentIntents + Webhook-Handler (Idempotent) | `welle-5`, `priority:high` | #5.1 | TODO (Plan 5-04) |
| #5.4 | apps/webapp | Cart-Page + Cart-Drawer | `welle-5`, `priority:high` | #5.2 | TODO (Plan 5-04) |
| #5.5 | apps/webapp | Checkout-Flow (Multi-Step + StripePaymentElement) | `welle-5`, `priority:high` | #5.3 | TODO (Plan 5-04) |
| #5.6 | apps/webapp | Order-Confirmation-Page + Order-History + Order-Detail | `welle-5`, `priority:high` | #5.3 | TODO (Plan 5-04+5-05) |
| #5.7 | apps/webapp | Producer-Kanban (Drag-and-Drop mit @dnd-kit) | `welle-5`, `priority:high` | #5.3 | TODO (Plan 5-05) |
| #5.8 | apps/server | Search-Service (pg_trgm + ILIKE-Fallback) | `welle-5`, `priority:medium` | — | TODO (Plan 5-03) |
| #5.9 | apps/webapp | Search-Page + SearchInput + FilterPanel + Suggestions | `welle-5`, `priority:medium` | #5.8 | TODO (Plan 5-03) |
| #5.10 | apps/server | Pickup-Locations + Slots-Schema (Migration 0012) | `welle-5`, `priority:high` | — | TODO (Plan 5-06) |
| #5.11 | apps/server | Group-Stats-Service (Revenue, Top-Products, Customer-Count) | `welle-5`, `priority:medium` | #5.1 | TODO (Plan 5-06) |
| #5.12 | apps/webapp | Group-Dashboard (Stats + Charts) | `welle-5`, `priority:medium` | #5.11 | TODO (Plan 5-06) |
| #5.13 | apps/webapp | Group-Products-Management (CRUD + Form) | `welle-5`, `priority:high` | #5.10 | TODO (Plan 5-06) |
| #5.14 | apps/webapp | Group-Settings + Members + Invite + Pickup-Locations | `welle-5`, `priority:medium` | #5.10 | TODO (Plan 5-06) |

## Welle 6 (Admin + Public-Pages + Analytics)

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #6.1 | apps/server | Admin-Endpoints (stats, users, groups, content-moderation) | `welle-6`, `priority:high` | — | TODO |
| #6.2 | apps/webapp | Admin-Dashboard (Overview, Users, Groups, Reports) | `welle-6`, `priority:high` | #6.1 | TODO |
| #6.3 | apps/webapp | Public-Marketing-Page mit Video-Hero | `welle-6`, `priority:medium` | — | TODO |
| #6.4 | apps/webapp | Public-Info-Pages (About, Imprint, Privacy, Terms) | `welle-6`, `priority:high` | — | TODO |
| #6.5 | apps/webapp | Municipal-Dashboard (5 Recharts-Charts, Mock-Data) | `welle-6`, `priority:medium` | — | TODO |
| #6.6 | apps/webapp | Plausible-Analytics-Integration (DSGVO-friendly) | `welle-6`, `priority:medium` | — | TODO |

## Production-Hardening

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #P.1 | apps/webapp | ✅ Sentry-Error-Tracking (initSentry + captureException) | `prod-hardening`, `priority:high` | — | **DONE** |
| #P.2 | apps/server | ✅ Rate-Limiting auf /auth/* (express-rate-limit) | `prod-hardening`, `priority:high` | — | **DONE** |
| #P.3 | apps/server | ✅ CORS-Whitelist (env-basiert, kein *) | `prod-hardening`, `priority:high` | — | **DONE** |
| #P.4 | apps/server | ✅ Pino-File-Transport (Production-Logging) | `prod-hardening`, `priority:high` | — | **DONE** |
| #P.5 | apps/server | ✅ DB-Migration-Strategy (idempotent, db:migrate) | `prod-hardening`, `priority:high` | — | **DONE** |
| #P.6 | apps/server | Rate-Limit-Redis-Store (cluster-safe) | `prod-hardening`, `priority:medium` | #P.2 | TODO |
| #P.7 | apps/server | ✅ Helmet-CSP-Production-Policy (defaultSrc 'self', OpenFreeMap+Nominatim allowlist, frameAncestors 'none', upgradeInsecureRequests) | `prod-hardening`, `priority:high` | — | **DONE** |
| #P.8 | apps/webapp | MapTiler-Integration (kleinere maplibre-gl) | `prod-hardening`, `priority:medium` | — | TODO |
| #P.9 | apps/server | Health-Checks (Postgres + Redis + Liveness/Readiness-Probes) | `prod-hardening`, `priority:medium` | — | TODO |
| #P.10 | apps/server | Pino-Log-Rotation in Production (5d/30d) — verify | `prod-hardening`, `priority:low` | #P.4 | TODO |

## DevOps / CI/CD

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #D.1 | . | CI/CD mit GitHub Actions (wartet auf Sebi's PAT mit workflow-Scope) | `devops`, `priority:high` | — | BLOCKED |
| #D.2 | . | Staging-Environment auf Railway | `devops`, `priority:high` | #D.1 | TODO |
| #D.3 | apps/server | DB-Backup-Strategy (tägliche Snapshots) | `devops`, `priority:high` | #P.5 | TODO |
| #D.4 | apps/webapp | Bundle-Size-Check in CI (rollup-plugin-visualizer) | `devops`, `priority:medium` | #D.1 | TODO |
| #D.5 | apps/webapp | Lighthouse-CI in Pipeline | `devops`, `priority:medium` | #D.1 | TODO |

## Direct-Messaging (Welle 4 Teil 2) — ✅ DONE (Commit `53babcc1`)

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #DM.1 | apps/server | ✅ Messages-Schema (threads + messages + DB-Trigger für last_message) | `welle-4-dm`, `priority:medium` | — | **DONE** |
| #DM.2 | apps/server | ✅ Messages-Endpoints (5 Routes: threads, messages, read, delete) | `welle-4-dm`, `priority:medium` | #DM.1 | **DONE** |
| #DM.3 | apps/webapp | Messages-Page + Thread-View (Polling-basiert) | `welle-4-dm`, `priority:medium` | #DM.2 | TODO (Welle 6) |
| #DM.4 | apps/webapp | WebSocket-Integration (Socket.io) für Realtime-Messages | `welle-4-dm`, `priority:medium` | #DM.2 | TODO (Welle 6) |

## Stats

- **Total Issues (Addendum, post 2026-07-24 Refresh)**: 42
- **DONE**: 9 (CookieConsent, BetaBanner, Sentry, Rate-Limit, CORS, Pino, DB-Migration, Helmet-CSP, Messages-Schema+Endpoints)
- **TODO**: 32
- **BLOCKED**: 1 (CI/CD wartet auf PAT)

## Reihenfolge-Empfehlung (post 2026-07-24 Plan-Refresh)

1. **Quick-Wins zuerst**: #P.6 (Redis-Store), #P.9 (Health-Checks)
2. **Welle 5 Cart+Stripe (REVENUE-CRITICAL)**: #5.1 → #5.2 → #5.3 → #5.4 → #5.5 → #5.6 → #5.7 (3-5 Tage)
3. **Welle 5 Group-Management parallel**: #5.10 → #5.11 → #5.13 → #5.14 → #5.12 (2-3 Tage)
4. **Welle 5 Search** (nice-to-have): #5.8 → #5.9 (1 Tag)
5. **Welle 4 Push-Notifications**: #4.5 → #4.6 → #4.7 (1.5 Tage)
6. **Welle 4 vite-imagetools**: #4.3 → #4.4 (0.5 Tage, optional)
7. **Welle 6 Admin + Public-Pages + Marketing**: #6.1-#6.6 (3-5 Tage)
8. **DevOps parallel**: #D.1 (CI/CD) sobald PAT da ist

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
