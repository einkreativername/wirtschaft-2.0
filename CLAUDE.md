# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

WIRtschaft 2.0 is a greenfield rewrite of a regional-products marketplace platform ("WIRtschaft 1.0"). Consumers, businesses (producers/craftsmen/services), and municipalities interact through user-formed "groups" (see Domain Model below). Docs and code comments are largely in German; the codebase itself (identifiers, types) is in English.

pnpm workspace monorepo:
- `apps/server` — Express 4 + Drizzle ORM (Postgres) + BullMQ (Redis) + Socket.io
- `apps/webapp` — Vite + React 19 + TanStack Query + React Router 7 + shadcn/ui + Tailwind
- `packages/shared` — Zod contracts, domain enums, types shared by both apps (imported as `@wirtschaft/shared`)
- `docs/superpowers/` — the authoritative spec pack (ADRs, per-wave specs, atomic implementation plans). **Read this before making architectural decisions** — see "Spec-driven workflow" below.

## Commands

Run from repo root (pnpm workspace filters apply to all `apps/*` and `packages/*`):

```bash
pnpm install          # install all workspace deps
pnpm dev              # server + webapp in parallel (watch mode)
pnpm build            # build all packages
pnpm lint             # eslint --max-warnings=0, all packages
pnpm typecheck        # tsc --noEmit, all packages
pnpm test             # vitest run, all packages
pnpm test:coverage    # vitest run --coverage, all packages
```

Scope any of these to one package with `pnpm --filter @wirtschaft/server <script>` (or `webapp` / `shared`), or `cd apps/server && pnpm <script>`.

Run a single test file or test name with vitest directly:
```bash
cd apps/server && pnpm vitest run src/modules/orders/__tests__/orderService.test.ts
cd apps/server && pnpm vitest run -t "should reject expired token"
```

Local infra (Postgres + Redis) via docker-compose:
```bash
docker compose up -d                    # start postgres + redis
docker compose --profile tools up -d    # + pgAdmin on :5050
bash scripts/db-reset.sh                # drop/recreate dev DB
```

Server-only DB scripts (`apps/server`):
```bash
pnpm db:migrate    # tsx src/db/migrate.ts
pnpm db:generate   # drizzle-kit generate (schema → SQL migration)
pnpm db:studio     # drizzle-kit studio
```

### Environment quirk

`.env.development` and `apps/server/src/test-setup.ts` point `DATABASE_URL`/`REDIS_URL` at `192.168.1.154` instead of `localhost` — this works around a Mac+Colima docker-proxy issue on this machine. If Postgres/Redis connections mysteriously fail, check this first before assuming docker-compose is broken.

### Test execution constraint

`apps/server/vitest.config.ts` forces `fileParallelism: false` and a single fork: all server tests share one Postgres/Redis instance and leak state across files if run in parallel (e.g. `userGroups`, `products`). Don't "fix" this by re-enabling parallelism.

## Architecture

### Server (`apps/server/src`)

Layering: `routes/*.ts` (Express routers — HTTP/validation concerns) → `modules/<domain>/*Service.ts` (business logic, DB access via Drizzle) → `db/schema.ts` (single Drizzle schema file, Postgres schema `wirtschaft2`).

- `app.ts` builds the Express app (`createApp()`); `index.ts` boots the HTTP server + BullMQ workers + graceful shutdown. Tests import `createApp()` directly (via supertest) rather than booting `index.ts`.
- Middleware order in `app.ts` matters: helmet → CORS → **Stripe webhook router (raw body, mounted before `express.json()`)** → `express.json()` → cookie-parser → request-id → health endpoints → rate-limited `/auth` → domain routers → 404 handler → central error handler.
- `middleware/auth.ts`: `requireAuth()` validates a Bearer JWT and attaches `req.user`; `requireRole()` checks role after it. Chain `requireAuth()` before any role/group check.
- `db/client.ts`: single pg `Pool` + Drizzle instance; sets `search_path` to `wirtschaft2, public` on every new connection (the `?schema=` query param in `DATABASE_URL` is not honored by node-postgres itself).
- `lib/`: cross-cutting singletons — `env.ts`, `logger.ts` (pino, never use `console.log` in production code), `auth.ts` (JWT sign/verify), `cache.ts`/`redis.ts` (ioredis), `queues.ts` (BullMQ setup + `shutdownWorkers()`), `error.ts` (`sendError()` helper for consistent error responses), `health.ts` (liveness/readiness).
- `workers/`: BullMQ worker registrations, loaded via `loadWorkers()` in `index.ts`.
- Errors are typed classes per domain, not thrown strings (e.g. `modules/user/errors.ts`), with a `code` discriminant (`'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION' | ...`).
- Test layout: colocated `__tests__/` next to the code they cover, both at `src/__tests__/` (app-level: health, middleware) and inside each `modules/<domain>/__tests__/`.

### Domain model (ADR-0007 — read before touching user/group/permission logic)

There is no separate "producer" or "consumer" table. Identity and profile are split:
```
users            — auth identity only (email, password hash, ...)
  ↔ user_groups  — many-to-many membership, carries role-in-group
groups           — the actual profile: type (CONSUMER | MUNICIPAL | BUSINESS),
                   subcategory (for BUSINESS: LANDWIRTSCHAFT, HANDWERK, HAUSVERWALTUNG, ...),
                   address/geo, verification state
```
`role_in_group` is `OWNER | STAFF | MEMBER | VIEWER` (permissions scale down in that order). A user can belong to multiple groups simultaneously (e.g. be a CONSUMER and STAFF of a BUSINESS group at once). Authorizing an action generally requires: valid JWT → membership in the target group → sufficient role-in-group → (sometimes) `groups.is_verified`. The JWT's own `role` claim is a coarse user-level role (`CONSUMER | STAFF | ADMIN | MUNICIPAL`), separate from `role_in_group`.

Other schema clusters in `db/schema.ts`: catalog (`products`, `offers`), messaging (`message_threads`, `messages`), commerce (`carts`, `cart_items`, `orders`, `order_items`, `payments`, `stripe_webhook_events`), pickup (`pickup_locations`, `pickup_slots`).

### Webapp (`apps/webapp/src`)

- Entry: `main.tsx` → `App.tsx`. Provider order matters: `ThemeProvider` → `QueryClientProvider` → `AuthProvider` → `BrowserRouter` → `ErrorBoundary` → `AppShell` wrapping `AppRoutes` (from `router.tsx`).
- `pages/` mirrors the marketplace's user-facing areas (`discover`, `products`, `cart`, `checkout`, `orders` + `orders/producer`, `groups` + `groups/producer`, `me`, `onboarding`, `auth`, `search`).
- `components/ui/` is the shadcn/ui-based design system layer; `components/theme/` holds the light/dark `ThemeProvider`; `components/map/` wraps MapLibre GL.
- `i18n/` uses i18next + react-i18next with `locales/de` and `locales/en` — German is the primary/default locale.
- Path alias `@/*` → `src/*` (see `tsconfig.json` / `vitest.config.ts`).
- Sentry (`lib/sentry.ts`) and Plausible analytics (`lib/plausible.ts`) are initialized in `main.tsx` before render.

### Shared package (`packages/shared/src/index.ts`)

Single-file source of truth for cross-app enums/types consumed by both server and webapp: `USER_ROLES`, `ORDER_STATUS`, `PAYMENT_STATUS`, etc. Add new cross-cutting domain enums/types here rather than duplicating them in server or webapp.

## Spec-driven workflow (docs/superpowers/)

This repo is being built plan-by-plan against a pre-written spec pack, not ad hoc. Before implementing anything non-trivial:

1. Check `docs/superpowers/adrs/0001..0010-*.md` — architectural decisions already made (domain strategy, MVP scope, test coverage targets, migration strategy, etc.) — don't relitigate these without writing a new ADR draft.
2. Check `docs/superpowers/specs/welle-{N}-*.md` for the current wave's scope, and `docs/superpowers/plans/welle-{N}-*.md` for the atomic implementation plan with acceptance criteria.
3. If something is genuinely unspecified, write an ADR/spec update and ask — don't invent architecture unilaterally or port 1.0 code verbatim.

Conventions mandated by the spec pack (`docs/superpowers/README.md`):
- **Commits:** Conventional Commits with scopes `user, catalog, pickup, geo, order, marketing, analytics, notifications, admin, auth, db, realtime, worker, webapp, docs, test, chore`.
- **TDD:** red → green → refactor for every change; test files live in `__tests__/` next to the code.
- **Coverage targets are staggered by domain criticality** (ADR-0009): 90% for auth/order/payment, 95% for geo distance calculations, 70% global default — not a flat threshold everywhere.
- Never `any` without an explicit comment justifying it; never `console.log` in production code (use the pino `logger`).
