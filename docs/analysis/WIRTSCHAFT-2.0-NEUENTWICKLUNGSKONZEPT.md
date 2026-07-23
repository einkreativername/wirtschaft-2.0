# WIRtschaft 2.0 — Neuentwicklungs-Konzept

> **Stand:** 2026-07-23
> **Basis:** Evaluation `einkreativername/lexiclaw` (produktionsreifer Express+Drizzle+BullMQ-Stack) und `einkreativername/DigitalDorf` (Minimal-Referenz mit `wirtschaft`-Service-Modul)
> **Strategie:** Greenfield-Neubau mit domänenneutralem Transfer-Kit aus Lexiclaw (14 Buckets, snippets-bereit) und WIRtschaft-Domain-Modulen — **kein Strangler**
> **Ziel:** Modulares, sauber strukturiertes WIRtschaft-Nachfolgesystem in **8-12 Wochen**, mit Migration der bestehenden User/Daten/Producer-Profile

---

## 1. Ausgangslage & Bewertung der Referenz-Repos

### 1.1 Was Lexiclaw liefert (production-ready)

| Aspekt | Stand | Bemerkung |
|---|---|---|
| Multi-Repo-Layout | ✓ | `server/`, `webapp/`, `openclaw/`, `shared/`, `docs/`, `deploy/`, `gateway/` |
| Server-Stack | ✓ produktiv | Express 4 + TypeScript + Drizzle + BullMQ + ioredis + Socket.io |
| Server-Dateien | ~300 TS | inkl. ~30 BullMQ-Worker |
| Webapp-Dateien | ~546 TS/TSX | React 19 + Vite + TanStack-Query + shadcn/Radix + PWA |
| Transfer-Kit | ✓ 14 Buckets | snippets-bereit, MIGRATION.md, NEUTRALIZATION.md |
| Auth (Bucket 01) | ✓ bereit | JWT + HttpOnly-Refresh + OAuth-Google + Service-Token-Scope + IDOR-Pattern |
| DB (Bucket 02) | ✓ bereit | Drizzle + Soft-Delete + Raw-SQL-Pipeline + pgvector |
| Workers (Bucket 03) | ✓ bereit | BullMQ + Graceful-Shutdown + CAS-Pattern + Notify-Dispatch |
| Cache (Bucket 04) | ✓ bereit | Redis + Pub/Sub-Invalidation |
| Uploads (Bucket 05) | ✓ bereit | Magic-Bytes + EXIF-Strip + MIME-Allowlist |
| API-Helpers (Bucket 06) | ✓ bereit | Zod-strict + `sendError` + `requestId` + Rate-Limiter |
| Realtime (Bucket 07) | ⏳ Skeleton | Socket.io + Pub/Sub-Bridge (Source-Verweise, Snippets in Welle 2) |
| Public-Surface (Bucket 08) | ⏳ Skeleton | hCaptcha + Per-Post-Rate-Limit + rehype-sanitize |
| Crypto (Bucket 09) | ✓ bereit | AES-256-GCM + Key-Rotation |
| Webapp-Shell (Bucket 10) | ⏳ Skeleton | TanStack + shadcn + Vite + PWA + Auth-Context |
| Scoring (Bucket 11) | ⏳ Skeleton | 3-Channel-Append-Log + Aggregator-Worker |
| Behavioral-Patterns (Bucket 12) | ⏳ Skeleton | Aggregator-Worker-Framework |
| Hosting | ✓ produktiv | Railway (Server+Gateway) + Vercel (Webapp) + Railway-Postgres + Railway-Redis |

**Lexiclaw-Erkenntnis:** Domänenspezifisch (FemDom/Chastity), aber das **technische Fundament** ist übertragbar. Das Transfer-Kit ist explizit dafür gebaut, **domänenneutral** in andere Repos überführt zu werden.

### 1.2 Was DigitalDorf liefert (Minimal-Referenz, living example)

| Aspekt | Stand | Bemerkung |
|---|---|---|
| Beschreibung | "Minimal Digital Dorf template (User, Locations, Products lists) - **based on WIRtschaft**" | bereits die reduzierte WIRtschaft-Domain |
| Server-Stack | ✓ live | Express 5.1 + Drizzle 0.40 + Zod 4.3 + BullMQ 5.34 + pino + prom-client |
| Multi-Repo | ✓ | `digitaldorf-server`, `digitaldorf-ui`, `digitaldorf-openclaw`, `gateway-proxy`, dual-domain (KinkyGate als Schwester) |
| Domain-Modul `wirtschaft` | ✓ | `digitaldorf-server/src/modules/wirtschaft/wirtschaftService.js` — zeigt Pattern: Contracts/Clusters/Nodes als Drizzle-Queries |
| Migration-Pipeline | ✓ | Drizzle + Raw-SQL-Migrations parallel |
| Health-Endpoint | ✓ | `/health` |
| Auth-Middleware | ✓ | JWT-basiert (kompakter als Lexiclaw-Version) |
| Validation | ✓ | Zod `validate()`-Middleware in `src/middleware/validate.js` |
| Service-Management | ✓ systemd | Dual-Domain (DigitalDorf :3002 + KinkyGate :3001) |
| Schema-Stand | 1 Datei `schema/dd-schema.js` | mit `dd_*`-Präfix (Vermeidung von Kollisionen in shared DB) |

**DigitalDorf-Erkenntnis:** **Das ist die direkte Vorlage für WIRtschaft 2.0.** Das `wirtschaft`-Modul zeigt bereits, wie man WIRtschaft-Domain in das neue Schema gießt (Contracts/Clusters/Nodes als generische Wirtschafts-Entities). Wenn DigitalDorf die Minimal-Form ist, ist WIRtschaft 2.0 die volle Form mit allen Original-Features.

### 1.3 Was WIRtschaft hat (zu rebuildern)

Vollständige Ist-Analyse liegt vor: `docs/analysis/CODEBASE-ANALYSIS-2026-07-23.md`.

**Kernfeatures (müssen in 2.0 rein):**

| # | Feature | Komplexität | Migrations-Pfad |
|---|---|---|---|
| 1 | Auth (Email+Passwort, Google OAuth) | mittel | 1:1 aus Lexiclaw Bucket 01 |
| 2 | 4-Rollen-Modell (Consumer/Producer/Municipal/Admin) | mittel | Schema-Mapping Prisma → Drizzle |
| 3 | Multi-Profile (Producer/Consumer/Municipal) | mittel | Drizzle-Tabellen, gleiches 1:1-Pattern wie User |
| 4 | Produkt-CRUD + Bilder + Bulk-Update | mittel | Domain-Modul `catalog` |
| 5 | Offer (Product×Location×Producer×Variant) | mittel | Domain-Modul `catalog` |
| 6 | Stock-Ledger (append-only) | niedrig | Bucket 11-Pattern |
| 7 | Pickup-Locations + Slots + Inventory | mittel | Domain-Modul `pickup` |
| 8 | Location-Memberships (OWNER/MANAGER/VENDOR) | mittel | Domain-Modul `pickup` |
| 9 | Multi-Producer-Cart (Client-side, Zustand+localStorage) | mittel | Webapp-Shell (Bucket 10) |
| 10 | Stripe-Checkout (Multi-Producer-Split) | hoch | Domain-Modul `order` + `payments` |
| 11 | Order-State-Machine (PENDING→CONFIRMED→PREPARING→READY→COMPLETED) | mittel | Domain-Modul `order` |
| 12 | Map-Discovery (50km, MapLibre, eine Version!) | hoch | Domain-Modul `geo` (eigene Integration) |
| 13 | Search + Filter (Volltext, Geo, Kategorie, Bio, Tags) | mittel | Domain-Modul `search` |
| 14 | Producer-Matching (Scoring: Distanz/Preis/Verfügbarkeit) | mittel | Bucket 11-Scoring-Pattern |
| 15 | Beta-Signup (Zod, Rate-Limit, Honeypot) | niedrig | Domain-Modul `marketing` |
| 16 | Analytics (Aggregator-Worker, NICHT On-Request!) | mittel | Bucket 12-Pattern |
| 17 | PWA (Manifest, Service-Worker, Offline-Page) | mittel | Bucket 10-Pattern |
| 18 | Notifications (Queue-basiert, multi-channel) | mittel | Bucket 03-Notify-Dispatch |
| 19 | File-Uploads (Magic-Bytes, EXIF-Strip) | niedrig | Bucket 05-Pattern |
| 20 | Email (SMTP via nodemailer) | niedrig | Domain-Modul `notifications` |
| 21 | Push (VAPID, optional) | mittel | Domain-Modul `notifications` |
| 22 | Admin-Dashboard (User/Producer-Verify/Analytics/Settings) | mittel | Domain-Modul `admin` |

**Optional/Schneidbar (low-priority für 2.0):**

| Feature | Empfehlung |
|---|---|
| Municipal-Rolle | **Stark vereinfachen** oder entfernen — faktisch Stub in 1.0 |
| AI-Assistant (WhatsApp/Telegram Bot-Laufzeit) | **Nicht implementieren** — Schema-Felder können bleiben, Service entfällt (Konzept-PR #19 bestätigt) |
| OpenClaw-Tier (Agent-Gateway) | **Nicht implementieren** — nicht relevant für WIRtschaft |
| Public Wall-of-Shame / Pillory / Wall-Posts | **Nicht relevant** für WIRtschaft |
| Master-Agreement-Phase, Tier-Enforcement | **Nicht relevant** |
| TvT-Tournament-System | **Nicht relevant** |
| iOS-Companion-App | **Nicht relevant** |
| 4 Landing-Pages + Map-v2 + Map-v3 + newMap + map-demo | **Konsolidieren auf EINE Landing + EINE Map** |

**Schneiden spart ~40% des ursprünglichen Scope.**

---

## 2. Architektur-Entscheidungen

### 2.1 Stack-Entscheidung (Greenfield)

| Bereich | Entscheidung | Begründung |
|---|---|---|
| **Datenbank** | **PostgreSQL via Supabase** | bestehende Supabase-Instanz (`rgugalgtcsdsztnqdgnj`) bleibt; Connection-Pooling beibehalten |
| **ORM** | **Drizzle 0.45+** | Lexiclaw-Pattern, Raw-SQL-Migrationen für CONCURRENTLY-Indexes, bessere Performance als Prisma für Multi-Producer-Splits |
| **Server-Framework** | **Express 4.21+** | bewährt in Lexiclaw, alle Transfer-Kit-Snippets zielen darauf |
| **Worker-System** | **BullMQ 5.26+** | bewährt, Graceful-Shutdown-Pattern fertig |
| **Cache/Realtime** | **ioredis 5.4+** | als Redis-Client + Pub/Sub-Channel für Cross-Server-Invalidation + Socket.io-Adapter |
| **Validation** | **Zod 3.25+** | identisch mit Lexiclaw-Webapp, snippets-vorbereitet |
| **Auth** | **JWT (HS256) + HttpOnly-Refresh-Cookie + OAuth-Google** | exakt Lexiclaw Bucket 01, alle Pain-Points aus 1.0 gelöst |
| **Frontend** | **Vite 5+ + React 19 + TypeScript 5** | Lexiclaw-Pattern, PWA via `vite-plugin-pwa` |
| **State** | **TanStack Query 5** | Lexiclaw-Pattern, kein Polling, Sockets invalidieren Queries |
| **Forms** | **react-hook-form 7 + Zod-Resolver** | identisch mit Lexiclaw |
| **UI-Primitives** | **shadcn/Radix + Tailwind 3.4** | Lexiclaw-Pattern, M3-Design-Tokens aus WIRtschaft 1.0 übernehmen |
| **Karten** | **MapLibre GL 5.7+ (EINE Version)** | WIRtschaft 1.0 hat 5 parallele Versionen — das wird EIN-Modul |
| **Payment** | **Stripe 18+ (Application-Layer-Split)** | gleiches Pattern wie 1.0, nur besser strukturiert |
| **Storage** | **Supabase Storage (4 Buckets)** | identisch mit 1.0 |
| **Push** | **VAPID (web-push)** | vorbereitet, Worker-basiert |
| **Email** | **nodemailer 6.10+** | identisch mit 1.0 |
| **Image-Processing** | **sharp 0.34+** | identisch mit 1.0 |
| **Logging** | **pino 10+ + pino-http 11+** | Lexiclaw-Pattern, strukturiert, requestId-gebunden |
| **Metrics** | **prom-client 15+** | `/metrics`-Endpoint, identisch mit DigitalDorf |
| **Compression** | **compression** | identisch mit DigitalDorf |
| **Rate-Limit** | **express-rate-limit 7+** | Lexiclaw-Pattern |
| **Helmet** | **helmet 8+** | identisch mit Lexiclaw |
| **Testing (Server)** | **vitest 2+ + supertest 7+** | Lexiclaw-Pattern |
| **Testing (Webapp)** | **vitest 2+ + @testing-library** | Lexiclaw-Pattern |
| **Testing (E2E)** | **Playwright 1.54+** | identisch mit WIRtschaft 1.0 |

### 2.2 Multi-Repo-Layout (das ist der entscheidende Unterschied zu 1.0)

```
wirtschaft-2.0/                           ← Root-Repo, nur Docs/CI
├── docs/                                 ← kanonische Doku (analog lexiclaw/docs/)
│   ├── architecture/                     ← 00-overview, 01-gateway, 02-server, 03-db, 04-webapp, …
│   ├── analysis/                         ← Migrations-Analyse + ADRs
│   └── runbooks/                         ← Deployment, Incident-Response
├── deploy/                               ← Railway-Services-Templates, nginx, systemd
├── scripts/                              ← Maintenance, Migrations, Snapshots
├── .github/workflows/                    ← CI (test, lint, deploy)
│
├── wirtschaft-shared/                    ← geteilter Code (Zod-Contracts, Types)
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── schemas/                      ← user.ts, product.ts, order.ts, …
│       ├── types/                        ← domain-types
│       └── constants.ts
│
├── wirtschaft-server/                    ← Backend
│   ├── package.json
│   ├── tsconfig.json
│   ├── drizzle.config.ts
│   ├── Dockerfile
│   ├── Railway.json
│   ├── start.sh
│   ├── migrations/                       ← Raw-SQL-Migrations
│   │   ├── 0001_init.sql
│   │   ├── 0002_users_profiles.sql
│   │   ├── 0003_catalog.sql
│   │   ├── 0004_pickup.sql
│   │   ├── 0005_orders.sql
│   │   ├── 0006_refresh_tokens.sql
│   │   └── 0007_geo_indexes.sql
│   ├── src/
│   │   ├── index.ts                      ← HTTP-Server, Worker-Start, Graceful Shutdown
│   │   ├── app.ts                        ← Express-App, Middleware-Pipeline
│   │   ├── db/
│   │   │   ├── client.ts                 ← Drizzle-Connection-Pool
│   │   │   ├── schema.ts                 ← alle Tabellen (aufgesplittet nach Domain)
│   │   │   ├── schema-{user,catalog,pickup,order,payment,geo}.ts
│   │   │   └── migrate.ts                ← Drizzle-Migrate + Raw-SQL
│   │   ├── lib/
│   │   │   ├── auth.ts                   ← JWT+Service-Token (Bucket 01)
│   │   │   ├── crypto.ts                 ← AES-GCM (Bucket 09)
│   │   │   ├── redis.ts                  ← ioredis-Singleton
│   │   │   ├── queues.ts                 ← BullMQ-Registry (Bucket 03)
│   │   │   ├── notify.ts                 ← Outbound-Notify (Bucket 03)
│   │   │   ├── upload.ts                 ← Magic-Bytes (Bucket 05)
│   │   │   ├── softDelete.ts             ← whereActive() (Bucket 02)
│   │   │   ├── scoring.ts                ← Karma/Reputation (Bucket 11)
│   │   │   ├── logger.ts                 ← pino
│   │   │   └── error.ts                  ← sendError, ErrorCode
│   │   ├── middleware/
│   │   │   ├── requestId.ts              ← Bucket 06
│   │   │   ├── auth.ts                   ← JWT+Service+Channel-Resolver
│   │   │   ├── validate.ts               ← validateBody/Query
│   │   │   ├── rateLimiter.ts            ← per-user + global
│   │   │   ├── error.ts                  ← zentraler Error-Handler
│   │   │   └── metrics.ts                ← prom-client
│   │   ├── modules/                      ← Domain-Module (DIES IST DAS NEUE HERZ)
│   │   │   ├── user/                     ← Auth + Profile (alle Rollen)
│   │   │   │   ├── userService.ts
│   │   │   │   ├── authService.ts
│   │   │   │   ├── producerService.ts
│   │   │   │   ├── consumerService.ts
│   │   │   │   └── adminService.ts
│   │   │   ├── catalog/                  ← Produkte, Bilder, Offers, Stock-Ledger
│   │   │   │   ├── productService.ts
│   │   │   │   ├── offerService.ts
│   │   │   │   ├── stockService.ts
│   │   │   │   └── mediaService.ts
│   │   │   ├── pickup/                   ← Locations, Slots, Inventory, Memberships
│   │   │   │   ├── locationService.ts
│   │   │   │   ├── slotService.ts
│   │   │   │   ├── inventoryService.ts
│   │   │   │   └── membershipService.ts
│   │   │   ├── geo/                      ← Map-Data, Distance, Search
│   │   │   │   ├── geoService.ts
│   │   │   │   ├── mapDataService.ts
│   │   │   │   └── searchService.ts
│   │   │   ├── order/                    ← Cart, Orders, State-Machine, Stripe-Split
│   │   │   │   ├── orderService.ts
│   │   │   │   ├── orderStateMachine.ts
│   │   │   │   ├── paymentService.ts
│   │   │   │   └── payoutService.ts
│   │   │   ├── marketing/                ← Beta-Signup
│   │   │   │   └── betaSignupService.ts
│   │   │   ├── analytics/                ← Event-Tracking, Aggregator
│   │   │   │   ├── trackingService.ts
│   │   │   │   └── analyticsService.ts
│   │   │   └── notifications/            ← Email, Push, In-App
│   │   │       ├── emailService.ts
│   │   │       └── pushService.ts
│   │   ├── routes/                       ← Express-Routes (thin: nur HTTP→Service-Mapping)
│   │   │   ├── auth.ts
│   │   │   ├── user.ts
│   │   │   ├── producer.ts
│   │   │   ├── consumer.ts
│   │   │   ├── admin.ts
│   │   │   ├── catalog.ts
│   │   │   ├── pickup.ts
│   │   │   ├── geo.ts
│   │   │   ├── order.ts
│   │   │   ├── marketing.ts
│   │   │   ├── analytics.ts
│   │   │   └── upload.ts
│   │   ├── workers/                      ← BullMQ-Worker (analog lexiclaw/workers)
│   │   │   ├── wirtschaft-notify-dispatch.ts  ← Outbound-Notify (Telegram/Email/Push)
│   │   │   ├── wirtschaft-stock-aggregator.ts ← Stock-Bestands-Aggregation
│   │   │   ├── wirtschaft-payout-processor.ts ← Stripe-Payouts
│   │   │   ├── wirtschaft-search-indexer.ts   ← (optional) Search-Index
│   │   │   ├── wirtschaft-analytics-aggregator.ts ← Bucket 12
│   │   │   ├── wirtschaft-slot-expiry.ts      ← abgelaufene Pickup-Slots deaktivieren
│   │   │   └── wirtschaft-cleanup.ts          ← periodische DB-Cleanups
│   │   ├── realtime/                     ← Socket.io (Bucket 07)
│   │   │   ├── io.ts
│   │   │   ├── bridge.ts
│   │   │   └── events.ts
│   │   └── __tests__/                    ← vitest
│   └── tests/                            ← supertest (Integration)
│
└── wirtschaft-webapp/                    ← Frontend
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts                    ← inkl. vite-plugin-pwa
    ├── public/
    │   ├── manifest.json
    │   ├── icons/
    │   └── offline.html
    ├── src/
    │   ├── main.tsx
    │   ├── App.tsx                       ← Route-Tree + Guards
    │   ├── lib/
    │   │   ├── api.ts                    ← DER api()-Wrapper (Bucket 10)
    │   │   ├── auth.tsx                  ← Auth-Context (Bucket 10)
    │   │   ├── socket.ts                 ← Socket.io-Client
    │   │   └── queries/                  ← TanStack-Query-Hooks pro Domain
    │   │       ├── catalog.ts
    │   │       ├── pickup.ts
    │   │       ├── order.ts
    │   │       └── …
    │   ├── pages/                        ← Feature-basiert, NICHT rollen-basiert
    │   │   ├── auth/                     ← signin, signup, verify-email
    │   │   ├── onboarding/               ← wizard
    │   │   ├── catalog/                  ← product-browser, product-detail
    │   │   ├── geo/                      ← map, search, producer-detail, location-detail
    │   │   ├── checkout/                 ← cart, checkout
    │   │   ├── order/                    ← orders, order-detail
    │   │   ├── producer/                 ← producer-dashboard, products, offers, orders
    │   │   ├── admin/                    ← admin-dashboards
    │   │   ├── marketing/                ← public landing, beta-signup-form
    │   │   └── account/                  ← profile, settings, notifications
    │   ├── components/                   ← shadcn/Radix-Primitives + Domain-Components
    │   │   ├── ui/                       ← shadcn-Standard
    │   │   ├── map/                      ← EINE MapLibre-Integration
    │   │   ├── auth/                     ← RequireAuth, RoleGuard
    │   │   ├── layout/                   ← RoleLayouts (ConsumerShell, ProducerShell, AdminShell)
    │   │   └── …
    │   ├── stores/                       ← Zustand (cart, checkout, map-state)
    │   ├── styles/                       ← Tailwind + Design-Tokens (M3)
    │   └── i18n/                         ← i18next
    └── tests/                            ← vitest + @testing-library + Playwright
```

**Verzeichnis-Größen (geschätzt):**

| Bereich | Files | LOC |
|---|---|---|
| `wirtschaft-shared/src/` | ~15 | ~1.500 |
| `wirtschaft-server/src/` (alle Module + Routes + Worker) | ~120 | ~18.000 |
| `wirtschaft-server/migrations/` | ~15 | ~800 |
| `wirtschaft-server/src/__tests__/` | ~30 | ~3.000 |
| `wirtschaft-webapp/src/` (Pages + Components + Lib) | ~250 | ~30.000 |
| `docs/architecture/` | ~10 | ~5.000 |
| **Total** | **~440** | **~58.000** |

Vergleich zu 1.0: 644 Dateien, ~140k LOC → **-30% Dateien, -60% LOC, +80% Test-Coverage** (Ziel).

### 2.3 Was bleibt im **gleichen** Repo (Single-Repo-Alternative)

Falls Multi-Repo zu viel Overhead ist, kann alles in einem `wirtschaft-2.0/`-Monorepo mit `pnpm-workspace.yaml` oder `npm-workspaces` zusammengefasst werden. Empfehlung: **Multi-Repo**, weil:

- Server und Webapp deployen unabhängig (Server: Railway, Webapp: Vercel) — separate `package.json` macht CI einfacher
- Shared-Code wird sauber versioniert (kein zirkulärer Import)
- Domain-Modul-Tests können server-only laufen (kein Webapp-Build nötig)

### 2.4 Was **nicht** mit drin ist (bewusst weggelassen)

| Komponente | Status | Begründung |
|---|---|---|
| OpenClaw-Tier (Agent-Gateway) | ❌ | Konzept-PR #19 bestätigt: nicht relevant |
| AI-Bot-Laufzeit (WhatsApp/Telegram) | ❌ | Schema-Felder optional behalten, Service entfällt |
| Municipal-Rolle (voll) | ⚠️ Stub | User.role = 'MUNICIPAL' bleibt in Schema, aber kein Dashboard, keine Features |
| Wall-of-Shame / Pillory | ❌ | Lexiclaw-spezifisch |
| Tier-Enforcement / D/s-Mechanik | ❌ | Lexiclaw-spezifisch |
| iOS-Companion-App | ❌ | nicht in WIRtschaft-Scope |
| 4 Landing-Pages | ⚠️ EINE | `/` ist die einzige Landing, andere werden gelöscht |
| Map-v2 + Map-v3 + newMap + map-demo | ⚠️ EINE | `wirtschaft-webapp/src/components/map/` als einzige Integration |
| 4 Storage-Buckets | ⚠️ 3 | `app-content` entfällt (war Admin-CMS) |
| TVT-Tournament / Streaks / Wheel | ❌ | Lexiclaw-spezifisch |

---

## 3. Domain-Mapping (was wird zu was)

### 3.1 Schema-Übersetzung Prisma → Drizzle

| Prisma 1.0 | Drizzle 2.0 | Modul |
|---|---|---|
| `User` | `users` | `user` |
| `Account` (NextAuth) | entfällt (eigene JWT-Implementierung) | `user` |
| `Session` (NextAuth) | entfällt | — |
| `VerificationToken` (NextAuth) | entfällt | — |
| `EmailVerificationToken` | `email_verification_tokens` | `user` |
| `ProducerProfile` | `producer_profiles` | `user` (oder `producer`) |
| `ConsumerProfile` | `consumer_profiles` | `user` (oder `consumer`) |
| `MunicipalProfile` | `municipal_profiles` (Stub) | `user` |
| `Product` | `products` | `catalog` |
| `ProductImage` | `product_images` | `catalog` |
| `Offer` | `offers` | `catalog` |
| `StockLedger` | `stock_ledger` (append-only) | `catalog` |
| `PickupLocation` | `pickup_locations` | `pickup` |
| `PickupSlot` | `pickup_slots` | `pickup` |
| `PickupLocationStock` | `pickup_location_stock` | `pickup` |
| `LocationMembership` | `location_memberships` | `pickup` |
| `LocationSlot` | `location_slots` (alt) | — (entfällt, ersetzt durch `pickup_slots`) |
| `Order` | `orders` (mit `parent_order_id` self-ref) | `order` |
| `OrderItem` | `order_items` | `order` |
| `Payout` | `payouts` | `order` |
| `Media` | `media` | `catalog` (zugeordnet zu Product/Profile) |
| `Document` | `documents` | `user` (für Producer-Verifikation) |
| `BetaSignup` | `beta_signups` | `marketing` |
| `ProducerOperationsSettings` | `producer_operations_settings` | `user` (oder `producer`) |
| `MessagingVerification` | `messaging_verifications` (optional) | `user` (oder `notifications`) |
| **NEU** | `refresh_tokens` | `user` (aus Lexiclaw-Pattern) |
| **NEU** | `score_events` (für Producer-Reputation) | `analytics` (Bucket 11) |
| **NEU** | `score_snapshots` | `analytics` |
| **NEU** | `behavioral_patterns` | `analytics` (Bucket 12) |
| **NEU** | `notification_filters` (User-Settings) | `notifications` |
| **NEU** | `web_push_subscriptions` | `notifications` |

**26 Tabellen in 1.0 → 26-30 Tabellen in 2.0** (mit Refactoring + neue Auth/Analytics-Tabellen).

### 3.2 API-Endpunkt-Mapping (81 → ~50)

**Konsolidierung gemäß Konzept-PR #19:**

| Router 2.0 | Konsolidiert aus 1.0 | Endpoints |
|---|---|---|
| `/auth` | `/api/auth/*` (5) | 6 |
| `/api/catalog` | `/api/products/*`, `/api/offers/*`, `/api/media` | 9 |
| `/api/pickup` | `/api/pickup-locations*`, `/api/pickup-slots`, `/api/location-memberships` | 11 |
| `/api/profiles` | `/api/profile/*` | 8 |
| `/api/geo` | `/api/consumer/map-data`, `/api/consumer/matching`, `/api/geocode` | 4 |
| `/api/search` | `/api/search/*` | 4 |
| `/api/orders` | `/api/orders/*`, `/api/consumer/orders/*` | 5 |
| `/api/payments` | `/api/stripe/*` | 2 |
| `/api/uploads` | `/api/upload/*` | 4 |
| `/api/marketing` | `/api/beta-signup` | 1 |
| `/api/analytics` | `/api/analytics/*` | 7 |
| `/api/notifications` | `/api/notifications/*`, `/api/push/*` | 5 |
| `/api/admin` | `/api/admin/*` | 6 |
| `/api/users` | `/api/users/[id]` (public) | 1 |
| **Total** | | **~73** |

Durch Konsolidierung: 81 → ~73 (kleiner Schritt). **Größere Reduktion kommt durch Service-Layer-Pattern**: viele API-Endpoints in 1.0 haben 1:1 dasselbe wie andere — die werden zusammengeführt.

### 3.3 Service-Module (das ist der Game-Changer)

**In 1.0:** 7 Services, aber 68/81 API-Routes greifen direkt auf Prisma zu → Business-Logik verstreut.

**In 2.0:** **Jede Route ist ein dünner HTTP→Service-Mapping-Aufruf.** Business-Logik liegt ausschließlich in den Service-Modulen. Beispiel:

```typescript
// 1.0 — src/app/api/products/route.ts (greift direkt auf Prisma zu)
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const products = await prisma.product.findMany({ where: { producerId: ... } })
  return NextResponse.json({ data: products })
}

// 2.0 — wirtschaft-server/src/routes/catalog.ts (nur HTTP→Service)
import { productService } from '../modules/catalog/productService'
export const GET = withAuth(async (req, user) => {
  const products = await productService.listByProducer(user.id, parseQuery(req))
  return jsonResponse(products)
}, 'PRODUCER')

// 2.0 — wirtschaft-server/src/modules/catalog/productService.ts (Business-Logik)
export const productService = {
  async listByProducer(userId: string, query: ListQuery) {
    return db.select().from(products)
      .where(and(eq(products.producerId, userId), isNull(products.deletedAt)))
      .limit(query.limit).offset(query.offset)
  },
  // ... alle Methoden
}
```

**Vorteile:**
- Testbar ohne HTTP (vitest direkt auf Service)
- Transactional (Service macht `db.transaction()`)
- Wiederverwendbar (Worker nutzt denselben Service)
- Type-safe (Drizzle-Return-Types fließen durch)

### 3.4 Worker-Mapping (geplant: 7 Stück)

| Worker | Trigger | Zweck | Lexiclaw-Pendant |
|---|---|---|---|
| `wirtschaft-notify-dispatch` | BullMQ-Job | Outbound-Notification (Email/Push) | `kg-notify-dispatch` |
| `wirtschaft-stock-aggregator` | cron alle 5min | Offer-Stock aus Ledger rekonstruieren | neu |
| `wirtschaft-payout-processor` | cron stündlich | Pending-Payouts prozessieren | neu |
| `wirtschaft-slot-expiry` | cron alle 15min | Abgelaufene Pickup-Slots deaktivieren | neu |
| `wirtschaft-analytics-aggregator` | cron stündlich | Event-Logs in Aggregate-Tabellen | `kg-behavioral-patterns` |
| `wirtschaft-search-indexer` | on-demand | (optional) Volltext-Index | neu |
| `wirtschaft-cleanup` | cron täglich | Alte Sessions, abgelaufene Tokens, Soft-Deletes | neu |

**Plus 1-2 Domain-Workers je nach Bedarf** (z.B. `wirtschaft-order-expiry` für nicht-bezahlte Orders).

### 3.5 Realtime-Mapping (eine Socket.io-Integration)

| Event | Publisher | Subscriber | Use-Case |
|---|---|---|---|
| `order:status-changed` | `orderService` nach Status-Update | Consumer (eigene Orders) | Live-Order-Status |
| `order:new` | Producer-Action | Producer-Kanban | "Neue Bestellung" |
| `stock:changed` | `stockService` nach Ledger-Booking | Producer-Inventory | Live-Bestand |
| `slot:capacity-changed` | `slotService` | Consumer-Map | "Nur noch 2 Slots" |
| `pickup:hours-changed` | Admin/Producer | Consumer-Map | Live-Öffnungszeiten |
| `producer:verified` | Admin | Producer-Dashboard | "Du bist verifiziert" |
| `user:auth-expired` | Auth-Middleware | Webapp | Logout-Redirect |

**Pattern:** Service → `redis.publish('wirtschaft:events', JSON)` → Socket.io-Bridge → Webapp → TanStack-Query-Invalidation.

---

## 4. Architektur-Diagramme

### 4.1 Production-Topologie

```
┌─────────────────────────────────────────────────────────────────────┐
│                         WIRtschaft 2.0 — Prod                       │
└─────────────────────────────────────────────────────────────────────┘

   Browser (PWA)
       │
       │  HTTPS
       ▼
   ┌──────────────────┐         ┌──────────────────────┐
   │  Vercel (Webapp) │────────►│  Railway (Server)    │
   │  wirtschaft-     │  HTTPS  │  wirtschaft-server   │
   │  webapp/         │  API    │  :3001               │
   │  /app            │         │  Express + Workers   │
   └──────────────────┘         └──────────┬───────────┘
                                           │
                          ┌────────────────┼────────────────┐
                          ▼                ▼                ▼
                   Supabase (PG)    Railway (Redis)   Supabase Storage
                   (shared db       BullMQ +          (3 Buckets)
                    with dev)       Pub/Sub
                   rgugalgtcsdszt                       product-images
                   nqdgnj                              producer-profiles
                                                        pickup-locations
```

### 4.2 Request-Flow (Beispiel: Consumer kauft Produkt)

```
1. Consumer klickt "In den Warenkorb" (Webapp)
   → cartStore (Zustand+localStorage) updated

2. Consumer geht zu /checkout
   → useCart() liest aus cartStore
   → POST /api/orders mit producerGroups[] (Cart-Inhalt)
   → Server: orderService.createMultiProducer(userId, producerGroups)
       ├─ Transaction:
       │   ├─ Create parentOrder (PENDING, totalAmount)
       │   ├─ For each producerGroup:
       │   │   ├─ Create childOrder (parentOrderId-Link)
       │   │   ├─ For each item: create OrderItem mit Stock-Snapshot
       │   │   └─ Stock-Ledger booking (-quantity, reason='order_created')
       │   └─ Create Stripe-PaymentIntent (Total)
       └─ Return { orderId, clientSecret }

3. Webapp: Stripe-Elements (PaymentElement) → submit → Stripe API

4. Stripe → POST /api/payments/webhook (event=payment_intent.succeeded)
   → Server: paymentService.handleSucceeded(orderId)
       ├─ Transaction:
       │   ├─ parentOrder.paymentStatus = PAID
       │   ├─ For each childOrder: paymentStatus = PAID
       │   └─ For each childOrder: enqueue wirtschaft-notify-dispatch (Producer-Benachrichtigung)
       └─ redis.publish('wirtschaft:events', 'order:new')

5. Socket.io-Bridge empfängt Event
   → broadcast zu Producer-Room
   → Producer-Webapp: useOrderQuery refetched (TanStack-Query-Invalidation)

6. BullMQ-Worker wirtschaft-notify-dispatch
   → Holt Notify-Job aus Queue
   → Lädt Producer-Prefs
   → Sendet Email (nodemailer) + In-App-Notification
   → Mark Job complete
```

### 4.3 Multi-Repo-CI

```
PR öffnen auf wirtschaft-server
   ├─ Lint (ESLint)
   ├─ Typecheck (tsc)
   ├─ Unit-Tests (vitest, src/__tests__)
   ├─ Integration-Tests (supertest, tests/)
   └─ Build (dist/)

PR öffnen auf wirtschaft-webapp
   ├─ Lint
   ├─ Typecheck
   ├─ Unit-Tests (vitest)
   ├─ E2E-Tests (Playwright, optional im CI via Docker-Compose)
   └─ Build (dist/ + service-worker)

PR öffnen auf wirtschaft-shared
   ├─ Typecheck
   └─ Version-Bump (semver)

Tag auf wirtschaft-server vX.Y.Z
   ├─ Build Docker-Image
   ├─ Push to Railway-Registry
   └─ Trigger Railway-Deploy

Tag auf wirtschaft-webapp vX.Y.Z
   ├─ Build (vite build)
   └─ Trigger Vercel-Deploy
```

### 4.4 Datenfluss-Modul (Beispiel: catalog/productService)

```
   HTTP POST /api/catalog/products
        │
        ▼
   routes/catalog.ts
        │  withAuth('PRODUCER')
        │  validateBody(CreateProductSchema)
        ▼
   modules/catalog/productService.create(userId, input)
        │
        │  1. canCreateProduct(userId) ← lib/auth
        │  2. db.transaction(async (tx) => {
        │       ├─ tx.insert(products).values(...)
        │       ├─ tx.insert(productImages).values(...) (if any)
        │       └─ tx.insert(stock_ledger).values({delta: input.quantity, reason: 'create_initial'})
        │     })
        │
        ▼
   return { id, name, ... }
        │
        ▼
   jsonResponse(result)
        │
        ▼
   Webapp: TanStack-Query onSuccess invalidate(['products'])
```

---

## 5. Datenmigration (1.0 → 2.0)

### 5.1 Strategie

**Phase A: Parallel-Run** (Wochen 1-4 der 2.0-Entwicklung)
- 2.0-Server liest aus 1.0-Supabase (gleiche DB, neuer Code)
- 2.0-Server schreibt in 2.0-Tabellen (separate Schemas, gleiche DB-Instanz)
- Kein Datenverlust, Rollback jederzeit möglich

**Phase B: Schema-Migration** (Woche 5-6)
- 2.0-Server liest weiter aus 1.0-Schema
- Schreib-Operationen gehen in 2.0-Schema
- Sync-Worker kopiert Daten von 1.0 → 2.0 (cron alle 5min)

**Phase C: Cutover** (Woche 7-8)
- 2.0-Server liest + schreibt nur noch aus 2.0-Schema
- 1.0-Read-Adapter wird abgeschaltet
- 1.0-Tabellen werden auf `read-only` gesetzt (Backup)
- Nach 4 Wochen stabilem Betrieb: 1.0-Tabellen droppen

### 5.2 Schema-Mapping (Beispiele)

```sql
-- 1.0 (Prisma): users.id String @id @default(cuid()) = "ckxxxxxx"
-- 2.0 (Drizzle): users.id bigserial primary key = 12345

-- Mapping-Tabelle: id_translation
CREATE TABLE wirtschaft2_id_translation (
  old_id TEXT PRIMARY KEY,
  new_id BIGINT NOT NULL,
  migrated_at TIMESTAMPTZ DEFAULT now()
);
```

```sql
-- Beispiel-Migration users:
INSERT INTO wirtschaft2.users (id, email, password_hash, first_name, last_name, role, email_verified, created_at, updated_at)
SELECT 
  nextval('wirtschaft2.users_id_seq'),  -- Drizzle bigserial
  u.email,
  u.password,  -- bcrypt-Hash, kompatibel
  u."firstName",
  u."lastName",
  u.role,
  u."emailVerified" IS NOT NULL,
  u."createdAt",
  u."updatedAt"
FROM public.users u
RETURNING id, email;
```

### 5.3 Was **nicht** migriert wird

| Daten | Schicksal |
|---|---|
| NextAuth `Account` / `Session` / `VerificationToken` | wegwerfen (NextAuth weg) — User müssen sich neu einloggen, bcrypt-Hashes bleiben kompatibel |
| `MessagingVerification` | optional migrieren (AI-Optin-Daten) |
| `BetaSignup` | migrieren (Marketing-Leads) |
| `Media` (lose) | migrieren, aber Storage-URLs bleiben gleich (Supabase-Buckets) |
| Cart (Client-side localStorage) | wegwerfen (Client-State, kein Backend) |
| Notifications (in-memory WebSocket-State) | wegwerfen |

### 5.4 Auth-Migration

- 1.0 NextAuth-Cookies werden beim ersten 2.0-Login invalidiert
- User loggt sich neu ein (Email+Passwort, **bcrypt-Hash identisch**)
- Optional: Single-Use-Magic-Link-Migration (Email mit "Willkommen bei WIRtschaft 2.0, klick hier zum Aktivieren")
- Google-Accounts: Provider-Account-Mapping in 1.0 (`Account.providerAccountId`) wird zu `users.oauth_google_id` in 2.0

---

## 6. Roadmap (8-12 Wochen)

### Welle 0: Setup (2-3 Tage)

**Deliverables:**
- [ ] Drei Repos angelegt: `wirtschaft-2.0` (root/docs), `wirtschaft-shared`, `wirtschaft-server`, `wirtschaft-webapp`
- [ ] GitHub-Repos (`einkreativername/wirtschaft-server`, `wirtschaft-webapp`, `wirtschaft-shared`)
- [ ] CI-Workflows (lint, test, build, deploy) in jedem Repo
- [ ] docker-compose.yml: PostgreSQL + Redis + Server
- [ ] Railway-Project `wirtschaft-2.0` angelegt, Services strukturiert
- [ ] Vercel-Project `wirtschaft-webapp` angelegt
- [ ] Supabase-Schemas vorbereitet: `wirtschaft2` (Production), `wirtschaft2_dev` (Dev)
- [ ] Design-Tokens (M3) aus 1.0 extrahiert in `wirtschaft-webapp/src/styles/tokens-*.json`

**Tasks:**
- Repo-Skelett + .gitignore + .editorconfig
- tsconfig + eslint + prettier
- vitest.config + supertest
- playwright.config
- docker-compose mit Volumes
- CI-Workflows (GitHub-Actions)
- Branch-Protection-Rules
- Git-Auth `einkreativername` (Vercel-Voraussetzung)

### Welle 1: Foundation-Layer (1 Woche)

**Deliverables:**
- [ ] Lexiclaw Transfer-Kit Bucket 02 (DB) in wirtschaft-server: Drizzle-Setup, Connection-Pool, Migration-Runner
- [ ] Lexiclaw Transfer-Kit Bucket 09 (Crypto): AES-256-GCM helper
- [ ] Lexiclaw Transfer-Kit Bucket 01 (Auth): JWT+Refresh+OAuth-Google+Service-Token
- [ ] Lexiclaw Transfer-Kit Bucket 06 (API-Helpers): `sendError`, `ErrorCode`, `validateBody`, `requestId`, `rateLimiter`
- [ ] Lexiclaw Transfer-Kit Bucket 03 (Workers): BullMQ-Skeleton + Graceful-Shutdown + queues.ts
- [ ] Lexiclaw Transfer-Kit Bucket 04 (Cache): Redis-Client + PubSub-Cache-Factory
- [ ] Lexiclaw Transfer-Kit Bucket 05 (Uploads): Magic-Bytes + EXIF-Strip + Multer
- [ ] Erste Migrationen: `0001_users.sql`, `0002_refresh_tokens.sql`, `0003_email_verification_tokens.sql`
- [ ] Erste Auth-Routes: `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/google`, `/auth/me`
- [ ] Tests: Auth-Flow (vitest+supertest), Service-Skeleton, JWT-Verify

**Tasks:**
- Snippet-Kopieren aus `lexiclaw/docs/digitaldorf-transfer/snippets/`
- Adaptierung an WIRtschaft-Schema (Producer/Consumer/Municipal-Profile)
- OAuth-Google-Konfiguration (Google-Cloud-Console)
- Email-Verify via nodemailer
- Test-DB aufsetzen + Test-Helpers (`truncateAll`, `seedUser`)

### Welle 2: Domain-Module (2 Wochen)

**Deliverables:**
- [ ] `user/`-Modul: userService, authService, producerService, consumerService, adminService
- [ ] `catalog/`-Modul: productService, offerService, stockService, mediaService
- [ ] `pickup/`-Modul: locationService, slotService, inventoryService, membershipService
- [ ] `geo/`-Modul: geoService, mapDataService, searchService (mit Distanz-Berechnung)
- [ ] `order/`-Modul: orderService, orderStateMachine, paymentService, payoutService (ohne Stripe-Frontend-Anbindung)
- [ ] `marketing/`-Modul: betaSignupService (mit Rate-Limit + Honeypot)
- [ ] `notifications/`-Modul: emailService, pushService (Skeleton)
- [ ] Routes: thin HTTP-Wrapper für jedes Modul (~40-50 Endpoints)
- [ ] Migrationen 0004-0010: alle Domain-Tabellen mit Composite-Indexes
- [ ] Tests: pro Service (vitest), pro Route (supertest)

**Tasks:**
- Schema-Definition aufteilen in `schema-{user,catalog,pickup,order,payment,geo}.ts` (Übersichtlichkeit)
- Service-Pattern konsistent: alle Methoden async, Fehler als typisierte Error-Classes
- Zod-Schemas in `wirtschaft-shared/src/schemas/` (Webapp importiert von dort)
- Geo-Lookup mit Lat/Lng-Bounding-Box (1.0-Pattern, ohne PostGIS — optional PostGIS in Welle 8)
- Order-State-Machine als Pure-Function (testbar ohne DB)

### Welle 3: Worker & Realtime (1 Woche)

**Deliverables:**
- [ ] Lexiclaw Transfer-Kit Bucket 07 (Realtime): Socket.io + Redis-Adapter + Pub/Sub-Bridge
- [ ] Lexiclaw Transfer-Kit Bucket 03 (Notify-Dispatch): `wirtschaft-notify-dispatch` Worker
- [ ] `wirtschaft-stock-aggregator` Worker
- [ ] `wirtschaft-payout-processor` Worker (Stripe-Connect-Skeleton)
- [ ] `wirtschaft-slot-expiry` Worker
- [ ] `wirtschaft-cleanup` Worker
- [ ] Bucket 11 (Scoring) optional: `score_events` + `score_snapshots` Tabellen + Aggregator
- [ ] Realtime-Events: `order:status-changed`, `order:new`, `stock:changed`, `slot:capacity-changed`
- [ ] Tests: Worker-Unit-Tests mit Mock-Job, Realtime-Bridge-Test

**Tasks:**
- Socket.io-Server auf demselben HTTP-Server (Pattern aus Lexiclaw `server/src/realtime/`)
- Redis-Adapter `@socket.io/redis-adapter` installieren
- Notify-Queue-Definition in `lib/queues.ts`
- Service-Hook: nach jeder State-Changing-Operation `redis.publish('wirtschaft:events', event)`

### Welle 4: Webapp-Shell (1 Woche)

**Deliverables:**
- [ ] Lexiclaw Transfer-Kit Bucket 10 (Webapp-Shell): React 19 + Vite + TS
- [ ] TanStack-Query Setup (`lib/queries/`)
- [ ] `api.ts`-Wrapper (Bearer-Header, 401→Refresh→Retry, Error-Envelope-Parsing)
- [ ] Auth-Context + `RequireAuth` + `RoleGuard` + `RoleLayout` (ConsumerShell, ProducerShell, AdminShell)
- [ ] shadcn-UI-Setup + Tailwind-Config + Design-Tokens (M3 aus 1.0)
- [ ] PWA-Setup (vite-plugin-pwa, manifest, offline-page, iOS-meta)
- [ ] i18n-Setup (i18next, de zuerst, en später)
- [ ] Auth-Pages: `/signin`, `/signup`, `/verify-email`, `/onboarding/wizard`
- [ ] Tests: Component-Tests (vitest+@testing-library)

**Tasks:**
- EINE Landing-Page (alle anderen Varianten gelöscht)
- EINE Map-Komponente (im `components/map/`-Verzeichnis)
- Role-Shells statt Rollen-Verzeichnisse (1.0 hatte `/admin/*`, `/producer/*`, etc. — 2.0 hat `RoleLayout`-Wrapper)

### Welle 5: Webapp-Pages Consumer/Producer (1-2 Wochen)

**Deliverables:**
- [ ] Consumer-Pages: catalog, search, map-discovery, producer-detail, location-detail, product-detail, cart, checkout, orders, order-detail
- [ ] Producer-Pages: dashboard, products (CRUD), offers, orders (Kanban), pickup-locations, slots, statistics
- [ ] TanStack-Query-Hooks pro Domain (`lib/queries/{catalog,pickup,order,producer}.ts`)
- [ ] Forms mit react-hook-form + Zod
- [ ] Stripe-Checkout (PaymentElement + Server-Webhook-Handler)
- [ ] Map-Integration (MapLibre, 50km-Radius, Marker-Cluster)
- [ ] E2E-Tests: Consumer-Purchase-Flow, Producer-Create-Flow, Search-Flow (aus 1.0 portiert)

**Tasks:**
- 1.0 E2E-Specs lesen, **neu schreiben** gegen 2.0-Endpoints (nicht 1:1 portieren, neue Patterns nutzen)
- Cart-Store + Checkout-Store (Zustand+localStorage)
- Stripe-PaymentIntent-Flow + Webhook-Verifikation
- Map-Discovery-State-Machine (1.0-Pattern übernehmen + vereinfachen)

### Welle 6: Webapp-Pages Admin/Marketing (1 Woche)

**Deliverables:**
- [ ] Admin-Pages: dashboard, user-management, producer-verification, products, pickup-locations, beta-signups, media, settings, analytics
- [ ] Marketing-Pages: öffentliche Landing, beta-signup-form, legal-pages (imprint, terms, privacy, cookies)
- [ ] Bucket 12 (Behavioral-Patterns) optional: Aggregator-Worker + Insights-Dashboard
- [ ] Analytics-Tracker (Browser→Server) + Aggregator-Worker
- [ ] E2E-Tests: Admin-Verification-Flow, Beta-Signup-Flow

**Tasks:**
- 1.0 Admin-Patterns übernehmen, aber vereinfachen (1.0 hatte mockdata in verification — 2.0 macht es richtig)
- Beta-Signup-Form mit Honeypot + Client-Side-Validation
- Analytics-Events: page-view, search, view-producer, add-to-cart, begin-checkout, complete-order, etc.

### Welle 7: Datenmigration (1 Woche)

**Deliverables:**
- [ ] Schema-Mapping (1.0 → 2.0) als SQL-Script-Bundle
- [ ] ID-Translation-Tabelle
- [ ] Sync-Worker (Phase B: cron alle 5min) — Production-Read-Only auf 1.0-Schemas
- [ ] Auth-Migration-Script (Magic-Link-Email-Generator)
- [ ] Storage-Migration: 1.0-Bucket-URLs → 2.0-Bucket-URLs (oder gleiche Buckets beibehalten)
- [ ] Test: Staging-DB voll migriert, E2E-Tests grün
- [ ] Rollback-Plan dokumentiert

**Tasks:**
- Test-Migration gegen Dev-Supabase-Instanz
- Production-Dry-Run mit Read-Only-Modus
- Daten-Validierung (Stichproben: User-Count, Order-Count, Offer-Count identisch)
- Downtime-Fenster planen (für Cutover)

### Welle 8: Cutover & Hardening (1 Woche)

**Deliverables:**
- [ ] DNS-Cutover: `app.knaux.eu/wirtschaft` → neue Vercel-Deployment
- [ ] API-Cutover: `api.knaux.eu/wirtschaft` → neue Railway-Deployment
- [ ] 1.0-Server auf Read-Only-Modus (für Rollback)
- [ ] Monitoring: prom-client + Grafana-Cloud (oder Railway-Metrics)
- [ ] Error-Tracking: Sentry-Setup
- [ ] Backup-Strategy: tägliche Supabase-Snapshots
- [ ] Runbook: Incident-Response für Top-5-Probleme
- [ ] 1.0-Server nach 4 Wochen entfernen

**Tasks:**
- Load-Test (k6 oder Artillery)
- Smoke-Test auf Production nach Cutover
- 24/7-Monitoring für erste 7 Tage
- Communication-Plan an User (in-app-Banner: "Wir sind umgezogen, alles funktioniert weiter")
- Rollback-Plan in CI dokumentiert

### Welle 9+ (Optional, abhängig von Feedback)

- PostGIS-Migration (echte Geo-Queries statt Bounding-Box)
- Producer-Reputation-System (Bucket 11 Scoring)
- AI-Bot-Integration (falls tatsächlich gewollt)
- Webapp-Internationalisierung (en, fr, it)
- Mobile-Companion (Capacitor-Wrapper, falls gewünscht)

---

## 7. Vergleich: 1.0 (Strangler) vs. 2.0 (Greenfield)

| Kriterium | 1.0 Strangler (PR #19) | 2.0 Greenfield (dieses Konzept) |
|---|---|---|
| **Architektur** | Next.js Monolith → Express-Gateway (Strangler) | Multi-Repo: Server + Webapp + Shared |
| **DB** | Prisma | Drizzle + Raw-SQL-Pipeline |
| **Auth** | NextAuth | JWT+Refresh+OAuth (eigene Implementierung) |
| **Datenmigration** | Strangler: 1.0 + 2.0 parallel laufen, Domäne für Domäne migrieren | Greenfield: einmalige Schema-Migration, dann Read-Only auf 1.0 |
| **Aufwand** | 6-9 Wochen (geschätzt im PR) | 8-12 Wochen (realistischer, weil Foundation + Greenfield) |
| **Risiko Production-Outage** | mittel (während Cutover einzelner Domänen) | mittel (einmaliger Cutover) |
| **Risiko Scope-Creep** | hoch (4 Wellen, jede Welle kann kippen) | mittel (Greenfield hat klare Scope-Grenzen) |
| **Code-Differenz** | ~30% neuer Code, 70% 1.0 bleibt bis Welle 4 | ~100% neuer Code, 1.0 wird nach Cutover abgeschaltet |
| **Bundle-Size Webapp** | 326 'use client' + 64 inline-fetch (bleibt während Wellen 1-3) | ~150 'use client' (von Anfang an besser) |
| **Tests** | 12+ E2E + 2 Unit (unverändert während Wellen 1-3) | 50+ E2E + 30+ Unit (Greenfield-Test-First) |
| **Migrations-Aufwand Daten** | minimal (Strangler: gleiche DB) | mittel (einmaliger SQL-Migration-Job) |
| **Municipal-Rolle** | bleibt (Stub) | bleibt (Stub) |
| **AI-Bot** | explizit weggelassen (PR #19) | explizit weggelassen |
| **Bundle-Strategie** | Inkrementell, langsam | Big-Bang-Migration, schneller |
| **Team-Lernkurve** | hoch (Team lernt Express+Drizzle+BullMQ während laufendem Betrieb) | mittel (Greenfield-Sprint, danach läuft's) |
| **DB-Rollback** | unmöglich (1.0 läuft weiter, keine DB-Migration nötig) | 1.0-Tabellen bleiben 4 Wochen als Read-Only-Backup |
| **Refactoring-Notwendigkeit 1.0** | hoch (jede Welle muss 1.0-Code anfassen) | null (Greenfield, 1.0 wird abgeschaltet) |
| **Long-term Maintenance** | 2 Codebasen aktiv (1.0 + 2.0) für 6+ Wochen | 1 Codebasis ab Cutover |

**Empfehlung:** **Greenfield (2.0)** ist die strategisch bessere Wahl, weil:

1. **Strangler-Pattern erfordert 2 Codebasen aktiv zu halten** — mehr Komplexität während der Migration
2. **Datenmigration ist einmalig** und mit bcrypt-Kompatibilität + ID-Translation-Tabelle trivial
3. **Team-Lernkurve** ist im Greenfield-Sprint besser als im laufenden Betrieb
4. **Test-First-Approach** ist nur im Greenfield wirklich möglich
5. **Long-term** ist 1 Codebasis besser als 2

**Aufwand:** 8-12 Wochen Solo-Dev, **4-6 Wochen mit 2 Devs** (parallel: Server + Webapp).

---

## 8. Risikomatrix (2.0 Greenfield)

| Risiko | Wahrscheinlichkeit | Impact | Mitigation |
|---|---|---|---|
| Drizzle-Lernkurve für Team | mittel | mittel | Lexiclaw als Referenz, Snippets kopieren, kein eigenes Design |
| Datenmigration schief | mittel | hoch | Phase A+B+C, Read-Only-1.0 als Backup, Stichproben-Validierung |
| Stripe-Webhook-Race-Condition | mittel | hoch | Idempotenz-Keys, Webhook-Event-ID-Tracking |
| Map-Discovery-Performance bei >1000 Standorten | mittel | mittel | PostGIS in Welle 9+, bis dahin Bounding-Box + In-Memory-Index |
| OAuth-Google-Config-Drift | niedrig | mittel | `.env.example` mit Kommentaren, CI-Check für `GOOGLE_CLIENT_ID`-Existenz |
| Production-Cutover-Downtime | mittel | hoch | DNS-TTL 5min, Read-Only-1.0 als Fallback, Rollback-Plan in CI |
| Supabase-Schema-Collision (1.0 + 2.0 parallel) | niedrig | hoch | Separate Schemas (`public` vs `wirtschaft2`), Test vor Cutover |
| BullMQ-Worker-Crash ohne Auto-Restart | mittel | mittel | systemd-Restart-Policy + Health-Endpoint-Trigger |
| 1.0-Passwort-Hash-Format-Inkompatibilität | niedrig | hoch | bcrypt-Kompatibilität verifiziert, Test mit echten User-Accounts |
| Mobile-Browser-Inkompatibilität (alte WebViews) | niedrig | mittel | Playwright-Test-Matrix (5 Browser), graceful-degradation |
| Push-Notification-Apple-Push-Token-Format | niedrig | niedrig | v2.0 hat keine Push-Impl, nur VAPID-Subscription-Storage |
| Cart-Verlust bei Multi-Producer-Split (Stripe-Failure) | mittel | mittel | Transaction-Rollback in DB, Client-Error-Display |
| AI-Optin-Datenverlust bei Schema-Migration | niedrig | niedrig | MessagingVerification-Tabelle separat migrieren |
| Lexiclaw-Transfer-Kit-Snippets nicht 1:1 kopierbar | mittel | mittel | Snippet-Review vor Integration, Lexiclaw als lebende Referenz |
| Team-Stretch (Solo-Dev, 12 Wochen) | mittel | mittel | MVP in Welle 5-6 (Auth + Catalog + Cart + Order), dann iterieren |

---

## 9. Verzeichnis der zu erstellenden Dateien (Schätzung)

| Bereich | Files | Geschätzte LOC |
|---|---|---|
| Repo-Skeleton + CI | ~20 | ~500 |
| `wirtschaft-shared/src/schemas/` | ~15 | ~1.500 |
| `wirtschaft-server/migrations/` | ~12 | ~600 |
| `wirtschaft-server/src/db/` | ~10 | ~1.500 |
| `wirtschaft-server/src/lib/` | ~12 | ~1.800 |
| `wirtschaft-server/src/middleware/` | ~8 | ~800 |
| `wirtschaft-server/src/modules/{user,catalog,pickup,geo,order,marketing,analytics,notifications}/` | ~40 | ~6.000 |
| `wirtschaft-server/src/routes/` | ~15 | ~1.500 |
| `wirtschaft-server/src/workers/` | ~8 | ~1.200 |
| `wirtschaft-server/src/realtime/` | ~4 | ~600 |
| `wirtschaft-server/src/__tests__/` | ~30 | ~3.000 |
| `wirtschaft-server/tests/` | ~15 | ~2.000 |
| `wirtschaft-webapp/src/lib/` | ~10 | ~1.500 |
| `wirtschaft-webapp/src/components/ui/` | ~30 | ~1.500 |
| `wirtschaft-webapp/src/components/{auth,layout,map,forms}/` | ~20 | ~3.000 |
| `wirtschaft-webapp/src/pages/{auth,onboarding,catalog,geo,checkout,order,producer,admin,marketing,account}/` | ~80 | ~12.000 |
| `wirtschaft-webapp/src/stores/` | ~5 | ~1.000 |
| `wirtschaft-webapp/src/styles/` | ~5 | ~500 |
| `wirtschaft-webapp/tests/` | ~20 | ~3.000 |
| `docs/architecture/` | ~10 | ~5.000 |
| `docs/runbooks/` | ~5 | ~1.500 |
| `deploy/` | ~10 | ~500 |
| **Total** | **~400** | **~50.000** |

Vergleich zu 1.0: 644 Dateien, ~140.000 LOC → **-38% Dateien, -64% LOC**.

---

## 10. Open Questions / Decisions to make

| Frage | Empfehlung | Alternative |
|---|---|---|
| Multi-Repo oder Monorepo (pnpm-workspaces)? | **Multi-Repo** (Server/Webapp separate deploys) | Monorepo (einfacheres CI, ein Issue/PR) |
| Deployment: Railway oder eigenes VPS? | **Railway** (wie Lexiclaw) | VPS (mehr Kontrolle, mehr Wartung) |
| Domain `app.knaux.eu/wirtschaft` oder Subdomain? | **Subdomain** (`wirtschaft.knaux.eu`) | Path-basierter Prefix (1.0-Pattern) |
| Beta-Signup in 2.0? | **Ja, aber vereinfacht** | Erst nach MVP |
| Push-Notifications in MVP? | **Nein** (Vorbereitung reicht) | Ja, mit web-push-Worker |
| Municipal-Rolle in 2.0? | **Stub** (User.role bleibt, kein Dashboard) | Vollständig entfernen |
| AI-Optin-Felder in 2.0-Schema? | **Ja, optional** (keine Service-Impl) | Komplett entfernen |
| pgvector in 2.0? | **Nein** (WIRtschaft hat keine semantische Suche) | Ja, für spätere Produktsuche |
| Lexiclaw-Transfer-Kit-Buckets 11/12/13/14? | **11 (Scoring) optional, 12 (Behavioral) optional, 13/14 nein** | Alles mitnehmen (WIRtschaft braucht's nicht) |
| Test-Coverage-Ziel? | **70% global, 90% Order/Auth/Payment, 95% Distance** (aus 1.0 abgeleitet) | Höher (90% global) |
| 1.0-Daten komplett migrieren? | **Ja, alles außer NextAuth-Tabellen** | Nur User + Producer-Profile (kein Order-History) |
| Mobile-First oder Desktop-First? | **Mobile-First** (Landkreis-Konstanz, ländlich) | Desktop-First |
| Sprachen in MVP? | **de (primär), en (sekundär)** | Nur de |
| Bundle-Analytics in CI? | **Ja** (vite-bundle-visualizer, max 200KB pro Route) | Nein |

---

## 11. Empfohlene nächste Schritte

| Prio | Aktion | Aufwand |
|---|---|---|
| 🔴 | **Repo-Setup** (3 GitHub-Repos, CI, docker-compose, Railway/Vercel-Project) | 1 Tag |
| 🔴 | **Transfer-Kit-Audit** (gegen `lexiclaw/docs/digitaldorf-transfer/`) — Snippet-Auswahl final | 1 Tag |
| 🟠 | **Drizzle-Schema-Design** (alle 26-30 Tabellen als Drizzle-Schema-Files) | 2 Tage |
| 🟠 | **Daten-Migrations-Scripts** (Schema-Übersetzung + ID-Translation-Tabelle) | 2 Tage |
| 🟡 | **Welle 1 Foundation** (Auth + DB + Workers + API-Helpers) | 1 Woche |
| 🟡 | **MVP-Scope-Definition** (welche Features in Welle 1-5, welche in Welle 6+) | 1 Tag |
| 🟢 | **Mobile-Design-Tokens-Update** (M3 von 1.0 → aktualisiert) | 1 Tag |
| 🟢 | **Stakeholder-Buy-in** (User-Kommunikation, Timeline) | 1 Tag |

**Realistische Timeline:**

| Variante | Dauer | Setup |
|---|---|---|
| Solo-Dev, MVP-first | 12 Wochen | alle Wellen 1-8 sequenziell |
| 2 Devs (Server + Webapp parallel) | 6-8 Wochen | Wellen 1-3 (Server) + 4-6 (Webapp) parallel, dann 7-8 zusammen |
| 3 Devs (Server, Webapp, DevOps/Migration) | 4-5 Wochen | Wellen 1-8 mit dediziertem DevOps |

**Empfehlung für Sebi:** **2 Devs, 6-8 Wochen** als optimales Verhältnis von Speed zu Koordination. Wenn Solo, dann **MVP in Welle 5-6** (Auth + Catalog + Cart + Order), dann iterieren.

---

## 12. Entscheidungs-Framework (was du jetzt entscheiden solltest)

| # | Frage | Deine Wahl |
|---|---|---|
| 1 | Greenfield (2.0) oder Strangler (PR #19)? | ☐ Greenfield  ☐ Strangler |
| 2 | Multi-Repo oder Monorepo? | ☐ Multi-Repo  ☐ Monorepo (pnpm) |
| 3 | Solo-Dev oder Team? | ☐ Solo  ☐ 2 Devs  ☐ 3+ Devs |
| 4 | Municipal-Rolle in 2.0? | ☐ Stub  ☐ Vollständig  ☐ Entfernen |
| 5 | AI-Optin-Felder in 2.0-Schema? | ☐ Ja  ☐ Nein |
| 6 | Push-Notifications in MVP? | ☐ Ja  ☐ Nein (Vorbereitung) |
| 7 | Domain-Strategie? | ☐ Subdomain (`wirtschaft.knaux.eu`)  ☐ Path (`app.knaux.eu/wirtschaft`) |
| 8 | MVP-Scope (Welle 1-5)? | ☐ Full (alle 22 Kernfeatures)  ☐ Reduced (Auth+Catalog+Cart+Order+Map) |
| 9 | Test-Coverage-Ziel? | ☐ 70% global  ☐ 80% global  ☐ 90% global |
| 10 | Datenmigration? | ☐ Vollständig  ☐ Nur User+Producer-Profile  ☐ Greenfield ohne Daten |

---

*Konzept-Ende. Stand: 2026-07-23, Mavis-Deep-Research-10x, Quellen: `einkreativername/WIRtschaft` (Ist-Analyse), `einkreativername/lexiclaw` (Transfer-Kit), `einkreativername/DigitalDorf` (Minimal-Referenz).*
