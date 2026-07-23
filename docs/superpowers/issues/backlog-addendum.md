# WIRtschaft 2.0 — Issue-Backlog Addendum (2026-07-23, Post-MVP)

> **Addendum zum Haupt-Backlog.** Enthält alle offenen Issues nach MVP-Webapp-Implementation (Phases 1-6 + Welle 4 partial).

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

## Welle 5 (Cart + Checkout + Stripe)

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #5.1 | apps/server | Orders-Schema (orders + order_items + payments) | `welle-5`, `priority:high` | — | TODO |
| #5.2 | apps/server | Cart-Endpoints (POST /cart, PATCH /cart/:id, DELETE) | `welle-5`, `priority:high` | #5.1 | TODO |
| #5.3 | apps/server | Stripe-Checkout-Session-Endpoint | `welle-5`, `priority:high` | #5.1 | TODO |
| #5.4 | apps/webapp | Cart-Page + Cart-Drawer | `welle-5`, `priority:high` | #5.2 | TODO |
| #5.5 | apps/webapp | Checkout-Flow (Stripe-Redirect) | `welle-5`, `priority:high` | #5.3 | TODO |
| #5.6 | apps/webapp | Order-Confirmation-Page | `welle-5`, `priority:high` | #5.3 | TODO |
| #5.7 | apps/webapp | Order-History in Profile | `welle-5`, `priority:medium` | #5.4 | TODO |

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
| #P.7 | apps/server | Helmet-CSP-Production-Policy (script-src 'self', etc.) | `prod-hardening`, `priority:high` | — | TODO |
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

## Direct-Messaging (Welle 4 Teil 2)

| Issue | Repo | Title | Labels | Depends-On | Status |
|---|---|---|---|---|---|
| #DM.1 | apps/server | Messages-Schema (threads + messages + read-receipts) | `welle-4-dm`, `priority:medium` | — | TODO |
| #DM.2 | apps/server | Messages-Endpoints (POST/GET threads, POST/GET messages) | `welle-4-dm`, `priority:medium` | #DM.1 | TODO |
| #DM.3 | apps/webapp | Messages-Page + Thread-View | `welle-4-dm`, `priority:medium` | #DM.2 | TODO |
| #DM.4 | apps/webapp | WebSocket-Integration (Socket.io) für Realtime-Messages | `welle-4-dm`, `priority:medium` | #DM.2 | TODO |

## Stats

- **Total Issues (Addendum)**: 32
- **DONE**: 6 (CookieConsent, BetaBanner, Sentry, Rate-Limit, CORS, Pino, DB-Migration)
- **TODO**: 26
- **BLOCKED**: 1 (CI/CD wartet auf PAT)

## Reihenfolge-Empfehlung

1. **Quick-Wins zuerst**: #P.6 (Redis-Store), #P.9 (Health-Checks), #P.7 (Helmet-CSP)
2. **Dann Welle 4 fertig**: #4.3-4.4 (vite-imagetools)
3. **Dann Welle 5 (kritisch für Revenue)**: #5.1-5.7
4. **Dann Welle 6 (Marketing + Admin)**: #6.1-6.6
5. **DevOps parallel**: #D.1 (CI/CD) sobald PAT da ist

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
