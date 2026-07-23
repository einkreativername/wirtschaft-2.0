# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

WIRtschaft 2.0 — greenfield successor of WIRtschaft 1.0, a regional-products platform. pnpm monorepo (Node 22+, pnpm 10+, TypeScript strict, ESM everywhere). Comments and docs are written in German; keep that convention.

**Spec-driven development:** `docs/superpowers/` is the spec pack and the source of truth. Before implementing anything, read `docs/superpowers/README.md`, the 10 ADRs in `docs/superpowers/adrs/`, and the plan for the current Welle (wave) in `docs/superpowers/plans/welle-N/`. Do not invent features that are not in a plan — the roadmap runs Welle 0 (setup) through Welle 8 (cutover). TDD (RED → GREEN → REFACTOR) is expected; `scripts/quality/tdd-enforce.sh <test-file>` verifies it.

## Commands

```bash
pnpm install                 # setup (Node 22+, pnpm 10+)
docker compose up -d         # Postgres 16 + Redis 7 (required for server tests/dev)
bash scripts/db-reset.sh     # reset local dev DB

pnpm dev                     # all workspaces in parallel (server tsc --watch + vite)
pnpm build / lint / typecheck / test   # recursive across all workspaces
bash scripts/quality/run-all.sh        # all quality gates (lint, typecheck, test, coverage, build, audit, commit format)
```

Per-workspace (workspaces: `@wirtschaft/server`, `@wirtschaft/webapp`, `@wirtschaft/shared`):

```bash
pnpm --filter @wirtschaft/server test                 # one workspace's tests
pnpm --filter @wirtschaft/server exec vitest run src/__tests__/lib/auth.test.ts   # single test file
pnpm --filter @wirtschaft/server exec vitest run -t "test name"                   # single test by name
```

Database (from `apps/server/`): `pnpm db:push` (run migrations via tsx), `pnpm db:generate` (drizzle-kit generate), `pnpm db:studio`, `pnpm db:reset`.

Notes:
- ESLint runs with `--max-warnings=0` — warnings fail the build.
- Server tests hit a **real Postgres and Redis** (no mocks for infra). `src/test-setup.ts` sets fallback `DATABASE_URL`/`REDIS_URL` pointing at a LAN IP (`192.168.1.154`, a Mac+Colima workaround); override via env if your Docker is on localhost.
- Coverage targets are per-domain (ADR-0009), enforced by `scripts/quality/coverage-gate.sh` (e.g. Auth/Order/Payment 90%, global 70%).
- Commits follow Conventional Commits (checked by the quality gate).

## Architecture

```
apps/server/     Express 4 + Drizzle + BullMQ (+ Socket.io in Welle 3)
apps/webapp/     Vite + React 19 + TanStack Query (skeleton so far)
packages/shared/ Domain enums/constants (UserRole, OrderStatus, PaymentStatus, …)
```

- **`@wirtschaft/shared` is consumed as source**, not built: its `exports` point at `src/index.ts`, and `tsconfig.base.json` maps the `@wirtschaft/shared` path. Adding an enum there is immediately visible to server and webapp.
- **ESM throughout**: all packages are `"type": "module"`; relative imports in the server use `.js` extensions (`./lib/logger.js`).

### Server (`apps/server/src/`)

- `app.ts` exports `createApp()` (Express app, no listener) — route tests use it with supertest. `index.ts` does the listening, loads workers, and handles graceful shutdown (SIGTERM/SIGINT → close HTTP, then `shutdownWorkers()`).
- **Layering:** `routes/` (Express routers, mounted in `app.ts`) → `modules/<domain>/` (e.g. `modules/user/` with `userService.ts` + `errors.ts` + `__tests__/`) → `db/`. New domain logic goes in a module, not in the route file.
- `middleware/`: `requestId`, `auth`, `validate` (Zod `validateBody`/`validateQuery` — validated query lands on `req.validatedQuery`), and a central `error.ts` handler. All error responses go through `sendError(res, status, message, code, details?)` producing the `{ error: { code, message, details } }` envelope with a fixed `ErrorCode` union (includes `IDOR_DENIED`).
- **IDOR safety is an explicit convention:** services take `requestingUserId`/`requestingUserRole` and reject when the target user doesn't match and the caller isn't `ADMIN` (see `modules/user/userService.ts`). Follow this pattern for any per-user resource.
- `lib/`: `auth.ts` (JWT: 15m access tokens, refresh-token rotation with `familyId` stored hashed in `refresh_tokens`; `JWT_SECRET` must be ≥32 chars), `cache.ts` (Redis cache with pub/sub invalidation channel), `queues.ts` (BullMQ singleton queue/worker registries — always use `getQueue(name)` / `registerWorker(name, processor)`, never construct Queues directly; shared Redis connection with `maxRetriesPerRequest: null`), `logger.ts` (pino), `upload.ts`, `password.ts`.
- `workers/index.ts` `loadWorkers()` dynamically imports every worker at startup — register new workers there.
- **Env vars are validated at import time** (`REDIS_URL`, `JWT_SECRET`, …) — modules throw on import if missing. `.env.development` (committed, dev-only values) documents all vars.

### Database

- Single Drizzle schema file `apps/server/src/db/schema.ts`; migrations in `apps/server/migrations/` via drizzle-kit.
- Everything lives in the Postgres schema **`wirtschaft2`** (ADR-0010: no 1.0 schema contamination); `scripts/init-db.sql` creates it plus extensions (uuid-ossp, pgcrypto, citext, pg_trgm) on first container start.
- **Soft delete:** tables carry `deletedAt`; every read query must filter with `whereActive(table.deletedAt)` from `db/softDelete.ts`.
- Convention: bigserial IDs, `withTimezone` timestamps, explicit named indexes (`idx_<table>_<col>`).
