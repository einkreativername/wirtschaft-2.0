# GitHub-Issues-Backlog für WIRtschaft 2.0

> **Stand:** 2026-07-23 (Rev1: Monorepo)
> **Zweck:** Vollständiger Issue-Backlog zum Anlegen in `einkreativername/wirtschaft-2.0` (Monorepo).
> **Pfade:** `apps/server`, `apps/webapp`, `packages/shared` (siehe ADR-0002-Rev1)
> **Labels:** `welle-{N}`, `priority-{high|medium|low}`, evtl. `bug`, `enhancement`, `docs`

---

## Welle 0: Setup (5 Issues)

| Issue | Repo | Title | Labels | Assignee |
|---|---|---|---|---|
| #1 | .  | Run init-repos.sh to create 4 GitHub repos | `welle-0`, `priority:high` | Sebi |
| #2 | apps/server | Skeleton: package.json + tsconfig + eslint + smoke test | `welle-0`, `priority:high` | — |
| #3 | apps/webapp | Skeleton: Vite + React + TanStack-Query + smoke test | `welle-0`, `priority:high` | — |
| #4 | packages/shared | Skeleton: Zod-Contracts + smoke test | `welle-0`, `priority:high` | — |
| #5 | apps/server | docker-compose: Postgres + Redis for local dev | `welle-0`, `priority:high` | — |
| #6 | apps/server | CI workflows: lint + typecheck + test (with services) | `welle-0`, `priority:medium` | — |
| #7 | apps/webapp | CI workflows: lint + typecheck + test + build | `welle-0`, `priority:medium` | — |
| #8 | apps/server | Run init-supabase-schemas.sh to create wirtschaft2 + wirtschaft2_dev | `welle-0`, `priority:high` | Sebi |
| #9 | apps/server | Railway: Create project + 3 services + env-vars | `welle-0`, `priority:medium` | Sebi |
| #10 | apps/webapp | Vercel: Create project + custom-domain + env-vars | `welle-0`, `priority:medium` | Sebi |

## Welle 1: Foundation (10 Issues)

| Issue | Repo | Title | Labels | Depends-On |
|---|---|---|---|---|
| #11 | apps/server | Bucket 02 DB: Drizzle + users + refresh_tokens schema | `welle-1`, `priority:high` | #5, #8 |
| #12 | apps/server | Bucket 02 DB: Migrations-Runner + db:push script | `welle-1`, `priority:high` | #11 |
| #13 | apps/server | Bucket 02 DB: Soft-Delete-Helper whereActive() | `welle-1`, `priority:medium` | #11 |
| #14 | apps/server | Bucket 09 Crypto: AES-256-GCM encrypt/decrypt/rotate | `welle-1`, `priority:high` | — |
| #15 | apps/server | Bucket 01 Auth: JWT sign/verify + refresh-token-hash | `welle-1`, `priority:high` | #14 |
| #16 | apps/server | Bucket 01 Auth: Service-Token with scope whitelist | `welle-1`, `priority:medium` | #15 |
| #17 | apps/server | Bucket 01 Auth: Middleware requireAuth + requireRole | `welle-1`, `priority:high` | #15 |
| #18 | apps/server | Bucket 01 Auth: Routes /auth/register, /login, /refresh, /logout, /me | `welle-1`, `priority:high` | #17 |
| #19 | apps/server | Bucket 06 API-Helpers: Zod validateBody/Query + sendError | `welle-1`, `priority:high` | — |
| #20 | apps/server | Bucket 06 API-Helpers: rateLimiter (global + auth-specific) | `welle-1`, `priority:medium` | #19 |
| #21 | apps/server | Bucket 06 API-Helpers: pino logger with secret-redaction | `welle-1`, `priority:medium` | — |
| #22 | apps/server | Bucket 03 Workers: BullMQ + queues.ts + registerWorker | `welle-1`, `priority:medium` | #5 |
| #23 | apps/server | Bucket 03 Workers: Graceful Shutdown in index.ts | `welle-1`, `priority:medium` | #22 |
| #24 | apps/server | Bucket 04 Cache: Redis PubSub-Cache factory | `welle-1`, `priority:low` | #5 |
| #25 | apps/server | Bucket 05 Uploads: Magic-Bytes + EXIF-Strip + safe-filename | `welle-1`, `priority:medium` | — |
| #26 | apps/server | IDOR-Prevention baseline tests | `welle-1`, `priority:high` | #15 |

## Welle 2: Domain-Module (15 Issues)

| Issue | Repo | Title | Labels | Depends-On |
|---|---|---|---|---|
| #27 | apps/server | Module user: userService (CRUD + IDOR-safe queries) | `welle-2`, `priority:high` | #18 |
| #28 | apps/server | Module user: producerService + producerProfile | `welle-2`, `priority:high` | #27 |
| #29 | apps/server | Module user: consumerService + consumerProfile | `welle-2`, `priority:high` | #27 |
| #30 | apps/server | Module user: adminService (User-Management + Verifikation) | `welle-2`, `priority:medium` | #27 |
| #31 | apps/server | Module catalog: productService + productSchema | `welle-2`, `priority:high` | #27 |
| #32 | apps/server | Module catalog: offerService (Product×Location×Producer) | `welle-2`, `priority:high` | #31 |
| #33 | apps/server | Module catalog: stockService (Ledger-Buchungen) | `welle-2`, `priority:high` | #32 |
| #34 | apps/server | Module catalog: mediaService (Image-Upload) | `welle-2`, `priority:medium` | #25, #31 |
| #35 | apps/server | Module pickup: locationService (CRUD + Memberships) | `welle-2`, `priority:high` | #28 |
| #36 | apps/server | Module pickup: slotService (Datum + Zeitfenster) | `welle-2`, `priority:high` | #35 |
| #37 | apps/server | Module pickup: inventoryService (Location×Product) | `welle-2`, `priority:medium` | #31, #35 |
| #38 | apps/server | Module geo: geoService (Haversine-Distance) | `welle-2`, `priority:high` | — |
| #39 | apps/server | Module geo: mapDataService (50km-Discovery) | `welle-2`, `priority:high` | #38 |
| #40 | apps/server | Module geo: searchService (Volltext + Filter) | `welle-2`, `priority:high` | #38 |
| #41 | apps/server | Module order: orderService (CRUD + State-Machine) | `welle-2`, `priority:high` | #31, #35 |
| #42 | apps/server | Module order: orderStateMachine (pure-function) | `welle-2`, `priority:high` | #41 |
| #43 | apps/server | Module order: paymentService (Stripe-Split) | `welle-2`, `priority:high` | #41 |
| #44 | apps/server | Module order: payoutService | `welle-2`, `priority:medium` | #41 |
| #45 | apps/server | Module marketing: betaSignupService (Zod + Rate-Limit + Honeypot) | `welle-2`, `priority:medium` | #20 |
| #46 | apps/server | Module notifications: emailService (SMTP) | `welle-2`, `priority:medium` | #21 |
| #47 | apps/server | Module notifications: inAppService (DB + Webapp-Polling) | `welle-2`, `priority:low` | #46 |
| #48 | apps/server | Routes: thin HTTP→Service-Mapping für alle Module | `welle-2`, `priority:high` | #27-#47 |
| #111 | packages/shared | **NEU:** E-Mail-Templates (10 Templates als MJML, i18n de+en, Render-Pipeline) | `welle-2`, `priority:high` | #46 |
| #112 | apps/server | **NEU:** Stripe-Webhook-Idempotency (webhook_events-Tabelle, 4 Event-Typen, Retry-Worker) | `welle-2`, `priority:high` | #43 |
| #113 | apps/server | **NEU:** DSGVO Art. 15+17 (Daten-Export als JSON+PDF, Account-Löschung mit 7d-Grace) | `welle-2`, `priority:high` | #27 |

## Welle 3: Realtime + Worker (5 Issues)

| Issue | Repo | Title | Labels | Depends-On |
|---|---|---|---|---|
| #49 | apps/server | Socket.io Server auf demselben HTTP-Server | `welle-3`, `priority:high` | — |
| #50 | apps/server | Redis-PubSub-Bridge für Cross-Server-Realtime | `welle-3`, `priority:high` | #49 |
| #51 | apps/server | Worker wirtschaft-notify-dispatch (Email + In-App) | `welle-3`, `priority:high` | #22, #46, #47 |
| #52 | apps/server | Worker wirtschaft-stock-aggregator (cron 5min) | `welle-3`, `priority:medium` | #33 |
| #53 | apps/server | Worker wirtschaft-slot-expiry (cron 15min) | `welle-3`, `priority:medium` | #36 |
| #54 | apps/server | Worker wirtschaft-cleanup (cron daily) | `welle-3`, `priority:low` | — |
| #55 | apps/server | Realtime-Events: order:status-changed, order:new, stock:changed | `welle-3`, `priority:high` | #50, #41 |

## Welle 4: Webapp-Shell (8 Issues)

| Issue | Repo | Title | Labels | Depends-On |
|---|---|---|---|---|
| #56 | apps/webapp | Vite + React 19 + TS Setup (PWA via vite-plugin-pwa) | `welle-4`, `priority:high` | — |
| #57 | apps/webapp | TanStack-Query Setup + api()-Wrapper (Bearer+401-Refresh) | `welle-4`, `priority:high` | #56 |
| #58 | apps/webapp | Auth-Context + RequireAuth + RoleGuard | `welle-4`, `priority:high` | #57, #18 |
| #59 | apps/webapp | shadcn-UI + Tailwind + Design-Tokens (M3) — **Rev1: BEIDE Primaries als Token** | `welle-4`, `priority:high` | #56 |
| #60 | apps/webapp | i18n-Setup (i18next, de) | `welle-4`, `priority:medium` | #56 |
| #61 | apps/webapp | Auth-Pages: signin, signup, verify-email | `welle-4`, `priority:high` | #58 |
| #62 | apps/webapp | Onboarding-Wizard (3 Steps, Role-Selection) | `welle-4`, `priority:medium` | #61 |
| #63 | apps/webapp | PWA-Setup: manifest, offline-page, iOS-Install | `welle-4`, `priority:medium` | #56 |
| #63a | apps/webapp | **NEU:** Material Symbols Rounded Font + Icon-Wrapper (Lucide-Migration) | `welle-4`, `priority:high` | #59 |
| #63b | apps/webapp | **NEU:** CookieConsentBanner (3-stufig, localStorage) | `welle-4`, `priority:high` | #59 |
| #63c | apps/webapp | **NEU:** Beta-Banner mit Smart-Timing (delay 2.5s, re-show 30/90 Tage) | `welle-4`, `priority:medium` | #59 |
| #63d | apps/webapp | **NEU:** vite-imagetools für AVIF/WebP srcSet + OptimizedImage-Component | `welle-4`, `priority:medium` | #56 |
| #114 | apps/webapp | **NEU:** Web-Push-Notifications (VAPID, Service-Worker-Push-Handler, 5 Notification-Typen) | `welle-4`, `priority:high` | #63 |

## Welle 5: Webapp Consumer/Producer-Pages (12 Issues)

| Issue | Repo | Title | Labels | Depends-On |
|---|---|---|---|---|
| #64 | apps/webapp | Pages catalog: product-browser, product-detail | `welle-5`, `priority:high` | #57 |
| #65 | apps/webapp | Pages geo: map-discovery (MapLibre, 50km-Radius) | `welle-5`, `priority:high` | #39, #57 |
| #66 | apps/webapp | Pages search: Volltext + Filter | `welle-5`, `priority:high` | #40, #57 |
| #67 | apps/webapp | Pages cart: Multi-Producer-Cart (Zustand) | `welle-5`, `priority:high` | #57 |
| #68 | apps/webapp | Pages checkout: Stripe-PaymentElement | `welle-5`, `priority:high` | #43, #67 |
| #69 | apps/webapp | Pages orders: list + detail | `welle-5`, `priority:high` | #55, #57 |
| #70 | apps/webapp | Pages producer: dashboard | `welle-5`, `priority:high` | #28 |
| #71 | apps/webapp | Pages producer: products (CRUD) | `welle-5`, `priority:high` | #31, #70 |
| #72 | apps/webapp | Pages producer: offers | `welle-5`, `priority:medium` | #32, #70 |
| #73 | apps/webapp | Pages producer: orders (Kanban) | `welle-5`, `priority:high` | #42, #70 |
| #74 | apps/webapp | Pages producer: pickup-locations + slots | `welle-5`, `priority:medium` | #35, #36, #70 |
| #75 | apps/webapp | Pages producer: statistics | `welle-5`, `priority:low` | #70 |

## Welle 6: Admin + Marketing + Analytics + Public-Pages (15 Issues)

| Issue | Repo | Title | Labels | Depends-On |
|---|---|---|---|---|
| #76 | apps/webapp | Pages admin: dashboard + user-management — **Rev1: Municipal-Dashboard inkludiert** | `welle-6`, `priority:medium` | #30 |
| #77 | apps/webapp | Pages admin: producer-verification — **Rev1: Region-spezifische Verify-Queue** | `welle-6`, `priority:medium` | #30, #70 |
| #78 | apps/webapp | Pages admin: products + pickup-locations | `welle-6`, `priority:low` | #31, #35 |
| #79 | apps/webapp | Pages admin: beta-signups | `welle-6`, `priority:low` | #45 |
| #80 | apps/webapp | Pages marketing: public landing (8 Sections) — **Rev1: 4→8 Sections** | `welle-6`, `priority:medium` | #59, #63a |
| #81 | apps/webapp | Pages marketing: beta-signup-form (im Hero, Anchor #beta-signup) | `welle-6`, `priority:medium` | #45, #80 |
| #82 | apps/webapp | Pages legal: imprint, terms, privacy, cookies | `welle-6`, `priority:low` | #80 |
| #83 | apps/webapp | Analytics: Browser-Tracker + Aggregator-Worker | `welle-6`, `priority:medium` | #22, #63b |
| #83a | apps/webapp | **NEU:** Section 1+8 — HeroTrust + LogoCloud + Footer6Column | `welle-6`, `priority:medium` | #80, #63a |
| #83b | apps/webapp | **NEU:** Section 2 — ValuePropositionGrid (6 USPs) | `welle-6`, `priority:medium` | #80, #63a |
| #83c | apps/webapp | **NEU:** Section 3 — TargetGroupsSplit (Consumer/Producer/**Municipal prominent**) | `welle-6`, `priority:high` | #80, #63a |
| #83d | apps/webapp | **NEU:** Section 4-6 — HowItWorks + ImpactStats + Testimonials | `welle-6`, `priority:medium` | #80, #63a |
| #83e | apps/webapp | **NEU:** Section 7 — NewsletterCTA (POST /api/newsletter/subscribe) | `welle-6`, `priority:medium` | #80, #45 |
| #83f | apps/webapp | **NEU:** Public-Pages (8) — /about, /careers, /press, /blog, /community, /status, /pwa-settings, /help/offline | `welle-6`, `priority:high` | #63a |
| #83g | apps/webapp | **NEU:** Municipal-Section in /about (id="municipal", Landing-CTA-Anchor) | `welle-6`, `priority:high` | #83f, #83c |
| #83h | apps/server | **NEU:** Newsletter-Subscribe-Route (POST /api/newsletter/subscribe) + Schema | `welle-6`, `priority:medium` | #19 |
| #83i | apps/server | **NEU:** Status-API (GET /api/status, /api/status/db, /api/status/realtime) | `welle-6`, `priority:medium` | #22 |
| #115 | apps/webapp | **NEU:** Municipal-Dashboard-Charts (Recharts, 5 Pages, CSV/PNG-Export) | `welle-6`, `priority:high` | #76, #83h |

## Welle 7: Datenmigration (8 Issues)

| Issue | Repo | Title | Labels | Depends-On |
|---|---|---|---|---|
| #84 | apps/server | Schema-Mapping-Script: Users (Phase A) | `welle-7`, `priority:high` | #11 |
| #85 | apps/server | Schema-Mapping-Script: refresh_tokens + email_verification | `welle-7`, `priority:high` | #84 |
| #86 | apps/server | Schema-Mapping-Script: producer_profiles + consumer_profiles | `welle-7`, `priority:high` | #84 |
| #87 | apps/server | Schema-Mapping-Script: products + offers + pickup_locations | `welle-7`, `priority:high` | #86 |
| #88 | apps/server | Schema-Mapping-Script: orders + order_items + payouts | `welle-7`, `priority:high` | #87 |
| #89 | apps/server | Schema-Mapping-Script: marketing + notifications + ai-optin | `welle-7`, `priority:medium` | #88 |
| #90 | apps/server | Sync-Worker (cron alle 5min) für Phase-B-Daten | `welle-7`, `priority:high` | #84-#89 |
| #91 | apps/server | Validierung: Stichproben + COUNT-Vergleich | `welle-7`, `priority:high` | #90 |

## Welle 8: Cutover + Hardening (6 Issues)

| Issue | Repo | Title | Labels | Depends-On |
|---|---|---|---|---|
| #92 | apps/server | DNS-Cutover: api.knaux.eu/wirtschaft → neue Deployment | `welle-8`, `priority:high` | Sebi |
| #93 | apps/webapp | Vercel-Cutover: wirtschaft.knaux.eu | `welle-8`, `priority:high` | Sebi |
| #94 | apps/server | 1.0-Server auf Read-Only-Modus | `welle-8`, `priority:high` | #92 |
| #95 | apps/server | Monitoring: Sentry-Setup | `welle-8`, `priority:high` | — |
| #96 | apps/server | Backup-Strategy: tägliche Supabase-Snapshots | `welle-8`, `priority:medium` | — |
| #97 | apps/server | Runbook: Incident-Response für Top-5-Probleme | `welle-8`, `priority:medium` | — |

## Anlegen in GitHub

```bash
# Mit gh CLI (Monorepo: 1 Repo für alle Issues)
gh issue create --repo einkreativername/wirtschaft-2.0 \
  --title "Bucket 02 DB: Drizzle + users + refresh_tokens schema" \
  --label "welle-1,priority:high" \
  --body "Spec: docs/superpowers/plans/welle-1/welle-1-01-db.md
Plan: docs/superpowers/plans/welle-1/welle-1-01-db.md

Acceptance:
- [ ] Drizzle-Connection läuft
- [ ] users + refresh_tokens Schema existieren
- [ ] Migration-Runner läuft
- [ ] Tests grün
- [ ] Coverage ≥ 80%"

# Oder via Bulk-Script:
bash scripts/setup/init-issues.sh --dry-run  # 115 Issues parsen
bash scripts/setup/init-issues.sh             # Echte Erstellung
```

## Notes

- Insgesamt **115 Issues** (Rev1: 97 + 13 Rev1 + 5 Top-Launch), gestaffelt nach Wellen
- Priorität: high (must-have für Welle) / medium (sollte-have) / low (nice-to-have)
- Dependencies: Issue #X blockiert Issue #Y (siehe Spalte)
- Implementation-Reihenfolge: Issues in numerischer Reihenfolge (gerade nummeriert)
- Specs pro Issue verweisen auf den entsprechenden Plan

## Rev1-Änderungen (Stand 2026-07-23, dev.digital-dorf.de-Evaluation + Top-5-Launch-List)

| Neue Issue-Gruppe | Anzahl | Was | Quelle |
|-------------------|--------|-----|--------|
| Welle 2 #111-#113 | 3 | E-Mail-Templates + Stripe-Webhook-Idempotency + DSGVO Export/Delete | Top-5-Launch-List |
| Welle 4 #63a-#63d, #114 | 5 | Material Symbols + CookieConsent + BetaBanner + vite-imagetools + Web-Push | dev.digital-dorf.de + Top-5 |
| Welle 6 #83a-#83i, #115 | 10 | 8 Landing-Sections + Public-Pages + Newsletter + Status-API + Municipal-Section + Dashboard-Charts | dev.digital-dorf.de + Top-5 |
| Municipal-UI-Erweiterung | +2 Tage Aufwand | In #76 + #77 inkludiert | ADR-0004 Rev1 |
| **Total neue Issues** | **+18** | (13 Rev1-Eval + 5 Top-5-Launch) | |

**Wichtig:** Welle 2 hat jetzt 18 statt 15 Issues. Welle 4 hat jetzt 13 statt 8 Issues. Welle 6 hat jetzt 16 statt 8 Issues.

## Top-5-Muss-vor-Launch-Liste

Diese 5 Issues sind Critical-Path für Launch — sie sind im Spec-Pack detailliert ausgearbeitet:

1. **#111 E-Mail-Templates (10)** — Welle 2 — `welle-2-09-email-templates.md`
2. **#112 Stripe-Webhook-Idempotency** — Welle 2 — `welle-2-10-stripe-webhook-idempotency.md`
3. **#113 DSGVO Art. 15+17** — Welle 2 — `welle-2-11-dsgvo-export-delete.md`
4. **#114 Web-Push-Notifications** — Welle 4 — `welle-4-05-push-notifications.md`
5. **#115 Municipal-Dashboard-Charts** — Welle 6 — `welle-6-08-municipal-charts.md`

Ohne diese ist Launch nicht compliance-fähig (DSGVO), nicht conversion-optimiert (Push, E-Mail), nicht robust (Stripe-Webhooks), und nicht Municipal-ready (Charts).

## Bulk-Creation via init-issues.sh

```bash
# Dry-Run (parsen ohne zu erstellen)
bash scripts/setup/init-issues.sh --dry-run

# Echte Erstellung (benötigt gh auth)
bash scripts/setup/init-issues.sh

# Mit Detail-Output
bash scripts/setup/init-issues.sh --verbose
```

Script parst automatisch die Backlog-Markdown inkl. Sub-Issue-IDs (#Na, #Nb, ...). Rev1-Info im Body markiert **NEU:**-Issues.

### Atomic Acceptance pro Rev1-Issue

- **#63a Material Symbols:** `rg "lucide-react"` = 0 Hits; Icon.tsx mit font-variation-settings Tests grün
- **#63b CookieConsent:** localStorage-Key `wirtschaft.consent`; 3 Buttons (Alle/Nur-essenzielle/Einstellungen)
- **#63c BetaBanner:** BETA_CONFIG mit `delayMs: 2500, reShowDaysAfterDismiss: 30, reShowDaysAfterSignup: 90, minVisitDurationMs: 120000`
- **#63d vite-imagetools:** OptimizedImage.tsx mit `<picture>` + AVIF/WebP srcSet; Hero-Image < 100KB
- **#80 8-Sections Landing:** Alle 8 Sections in `Landing.tsx`; Municipal-Card mit `border-2 border-primary` + Badge
- **#83a-#83e Sections:** Pro Section eigene Component + i18n-Content (de + en) + Tests ≥ 70%
- **#83f Public-Pages:** 8 Routes; /about mit id="municipal"; Blog mit gray-matter
- **#83g Municipal-Section:** Verlinkt von Landing TargetGroups-Municipal-CTA
- **#83h Newsletter-API:** Zod-validated, Rate-Limit, Honeypot, optional Double-Opt-In
- **#83i Status-API:** Health-Check für 5 Services (API, Webapp, DB, Realtime, Email)
