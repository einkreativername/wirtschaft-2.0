# AGENTS.md

WIRtschaft 2.0 — greenfield Nachfolger einer regionalen Produkte-Plattform. pnpm-Workspace-Monorepo (TypeScript 5, Node ≥ 22, pnpm ≥ 10). Consumers, Businesses und Kommunen interagieren über vom User gebildete „groups" (siehe `docs/superpowers/adrs/0007-*.md`). Docs/Kommentare überwiegend Deutsch, Code-Identiferen Englisch.

## Setup commands

- Install:        `pnpm install`
- Dev (parallel): `pnpm dev`
- Build:          `pnpm build`
- Test:           `pnpm test` (Vitest)
- Coverage:       `pnpm test:coverage`
- Lint:           `pnpm lint` (ESLint, `--max-warnings=0`)
- Typecheck:      `pnpm typecheck` (tsc --noEmit)
- DB migrate:     `pnpm --filter @wirtschaft/server db:migrate`
- DB studio:      `pnpm --filter @wirtschaft/server db:studio`
- Bundle analyze: `pnpm --filter @wirtschaft/webapp analyze` → `apps/webapp/dist/stats.html` (Treemap mit gzip + brotli)
- Size gates:     `pnpm --filter @wirtschaft/webapp size` (Liest `apps/webapp/.size-limit.json`, läuft automatisch via CI sobald #D.1 steht)

Per-Package-Scope: `pnpm --filter @wirtschaft/server <script>` (oder `webapp` / `shared`), bzw. `cd apps/<pkg> && pnpm <script>`.
Single-Test: `cd apps/server && pnpm vitest run src/modules/orders/__tests__/orderService.test.ts` (oder `-t "<name>"`).

## Project layout

- `apps/server/`      — `@wirtschaft/server`: Express 4 + Drizzle ORM (Postgres, schema `wirtschaft2`) + BullMQ (Redis) + Socket.io. Layering: `routes/*` → `modules/<domain>/*Service.ts` → `db/schema.ts` (single schema file).
- `apps/webapp/`      — `@wirtschaft/webapp`: Vite + React 19 + TanStack Query + React Router 7 + shadcn/ui (Tailwind). Provider-Reihenfolge in `main.tsx` ist signifikant: `ThemeProvider` → `QueryClientProvider` → `AuthProvider` → `BrowserRouter` → `ErrorBoundary` → `AppShell`.
- `packages/shared/`  — `@wirtschaft/shared`: Zod-Contracts, Domain-Enums, geteilte Types. Single source of truth für Cross-App-Konstanten (`USER_ROLES`, `ORDER_STATUS`, …). Neue Cross-Cutting-Enums hier hinzufügen, nicht duplizieren.
- `docs/superpowers/` — autoritativer Spec-Pack: 10 ADRs, Wellen-Specs, atomare Implementation-Pläne. **Vor Architektur-Entscheidungen hier nachschlagen** (siehe „Spec-driven workflow").
- `docs/operations/`  — Runbooks (Deploy, Backup/Restore, Incident).
- `scripts/`          — Setup + DB-Backup/Restore + Quality-Gates.
- `docker-compose.yml` — lokale Infra: Postgres + Redis (+ pgAdmin via `--profile tools`).

## Code style

- TypeScript strict (`tsconfig.base.json`: `strict`, `noImplicitAny`, ES2022, `moduleResolution: bundler`). Path-Aliase: `@wirtschaft/shared` → `packages/shared/src/index.ts`; webapp hat zusätzlich `@/*` → `src/*`.
- ESLint flat config in jedem Package, `pnpm lint` schlägt mit `max-warnings=0` fehl.
- **Kein `any`** ohne expliziten Kommentar, der den Use-Case rechtfertigt. **Kein `console.log`** in Production-Code — Server: pino-Logger aus `apps/server/src/lib/logger.ts`; Webapp: vorhandene Logger-Konventionen.
- Server-Middleware-Reihenfolge in `app.ts` ist relevant: helmet → CORS → **Stripe-Webhook (raw body, VOR `express.json()`)** → `express.json()` → cookie-parser → request-id → health → rate-limited `/auth` → domain routers → 404 → central error handler.
- Errors: typisierte Klassen pro Domain (`modules/<domain>/errors.ts`) mit `code`-Discriminant (`'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION' | …`), keine geworfenen Strings.
- **DB Read/Write-Split (Welle 9 #9.2):** `db` (write) und `dbRead` (read) aus `apps/server/src/db/client.js`. SELECT-Queries in Read-Heavy-Services (catalog, reviews, search, …) nutzen `dbRead`; INSERT/UPDATE/DELETE bleiben auf `db`. Dev/Test ohne `DATABASE_READ_URL` fällt transparent auf Primary zurück — `hasReadReplica` ist `false`. Production-Deploy mit Replica setzt `DATABASE_READ_URL`. Health-Endpoint `/health/ready` zeigt `replica: active|fallback|down`.

## Testing instructions

- Framework: **Vitest**. Test-Dateien koloziert in `__tests__/` neben dem Code (sowohl `src/__tests__/` app-level als auch in jedem `modules/<domain>/__tests__/`).
- **TDD**: red → green → refactor für jede Änderung.
- **Coverage-Ziele sind gestaffelt nach Domain-Kritikalität** (ADR-0009): 90% für auth/order/payment, 95% für geo distance calculations, 70% global default. Nicht flach überall.
- **Test-Execution-Constraint**: `apps/server/vitest.config.ts` erzwingt `fileParallelism: false` und einen einzigen Fork — Server-Tests teilen sich eine Postgres/Redis-Instanz und leaken State (z.B. `userGroups`, `products`). **Nicht „fixen" durch Re-Enabling von Parallelism.**
- **Environment-Quirk**: `.env.development` ist gitignored. Vorlage `.env.development.example` zeigt auf `localhost`. `apps/server/src/test-setup.ts` fällt ohne gesetzte `DATABASE_URL`/`REDIS_URL` auf `192.168.1.154` zurück (Workaround für Mac+Colima). Für Docker-Compose und CI die Variablen auf localhost setzen. Der Server-Dev-Start liest `apps/server/.env`, sonst die Root-`.env.development`.
- Lokale Infra starten: `docker compose up -d` (nur DB+Redis) bzw. `docker compose --profile tools up -d` (mit pgAdmin auf :5050).
- **Nach `db:reset` immer seed laufen lassen** — `pnpm --filter @wirtschaft/server db:migrate && cd apps/server && npx tsx scripts/seed-konstanz.ts`. Sonst ist die DB leer und Discover/Search/Products zeigen 0 Items.
- **Test-User-Setup:** `cd apps/server && npx tsx scripts/seed-test-roles.ts` — legt 4 User an (audit-{consumer,producer,admin,muni}@wirtschaft.local, alle Passwort `Test1234!`). Wichtig: das Script setzt `is_active=true` und `deleted_at=NULL` via `onConflictDoUpdate`, weil vorherige Test-Runs die User soft-deleted haben könnten.
- **Rate-Limit in Dev deaktivieren:** Setze `AUTH_RATE_LIMIT_DISABLED=1` in `.env.development`, sonst sperrt 10 Requests / 15min jeden Login-Sweep. Production bleibt aktiv.
- Vor PR: alle Tests grün, Lint ohne Warnings, Typecheck clean.

## Agent toolkit

Slash-Commands und Review-Agents: `.claude/` / `.grok/`. Kurzer Index in `CLAUDE.md`.

## Spec-driven workflow (docs/superpowers/)

Repo wird plan-by-plan gegen einen vorgeschriebenen Spec-Pack gebaut, nicht ad hoc. Vor nicht-trivialen Änderungen:

1. **ADRs prüfen** unter `docs/superpowers/adrs/0001..0010-*.md` — bereits entschiedene Architektur (Domain-Strategie, MVP-Scope, Coverage-Targets, Migrations-Strategie, …). Nicht relitigieren ohne neuen ADR-Draft.
2. **Aktuelle Welle lesen**: `docs/superpowers/specs/welle-{N}-*.md` (Scope) und `docs/superpowers/plans/welle-{N}-*.md` (atomarer Implementation-Plan mit Acceptance-Kriterien).
3. Wenn etwas genuin unspecified ist: ADR/Spec-Update schreiben und fragen — **nicht** unilateral Architektur erfinden oder 1.0-Code 1:1 portieren.

## PR & commit conventions

- Branch from `main`; nie direkt auf `main` pushen.
- Conventional Commits mit **fixen Scopes**: `user, catalog, pickup, geo, order, marketing, analytics, notifications, admin, auth, db, realtime, worker, webapp, docs, test, chore`.
- Open PR via `gh pr create` sobald CI grün ist.
- Commits bündeln logisch zusammenhängende Änderungen — nicht „WIP" squashen ohne Review.

## Security

- **Keine Secrets committen** — `.env`, `.env.local`, `.env.production`, `.env.development` sind in `.gitignore`. Für lokale Entwicklung `.env.development.example` nach `.env.development` kopieren.
- JWT-Auth serverseitig: `middleware/auth.ts` → `requireAuth()` validiert Bearer-JWT, hängt `req.user` an; `requireRole()` danach chainen. Vor jedem Role/Group-Check `requireAuth()` zuerst.
- Authorization-Pattern (siehe ADR-0007): valid JWT → Membership in target group → ausreichende `role_in_group` (OWNER > STAFF > MEMBER > VIEWER) → ggf. `groups.is_verified`. Der `role`-Claim im JWT ist User-Level (`CONSUMER | STAFF | ADMIN | MUNICIPAL`) und separat von `role_in_group`.
- Stripe-Webhook-Router MUSS vor `express.json()` gemountet sein (raw body erforderlich).
