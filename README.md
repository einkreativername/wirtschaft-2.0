# WIRtschaft 2.0

Greenfield-Nachfolger von WIRtschaft 1.0 — regionale Produkte-Plattform.

> **Status:** 🚧 Welle 0 / Plan 01 — Repo-Skeleton
> **Architektur:** Monorepo (pnpm-Workspaces)
> **Stack:** TypeScript 5+, Node.js 22+, Express 4, Vite + React 19, TanStack Query

## Architektur

```
wirtschaft-2.0/
├── apps/
│   ├── server/         # Express + Drizzle + BullMQ + Socket.io
│   └── webapp/         # Vite + React 19 + TanStack + shadcn/ui
├── packages/
│   └── shared/         # Zod-Contracts, Domain-Enums, E-Mail-Templates
├── docs/               # Spec-Pack (ADRs, Pläne, Design-Files, Analyse)
├── scripts/            # Setup + Quality-Scripts
└── .github/workflows/  # CI (lint, typecheck, test, build)
```

## Setup

```bash
# Voraussetzungen: Node 22+, pnpm 10+
pnpm install

# Lokale Env anlegen (Datei ist gitignored). Secrets selbst eintragen.
cp .env.development.example .env.development

# Infra: Postgres + Redis (docker compose, localhost:5432 / :6379)
docker compose up -d
pnpm --filter @wirtschaft/server db:migrate

# Tests
pnpm test

# Lint + Typecheck
pnpm lint
pnpm typecheck

# Build
pnpm build

# Dev-Mode (parallel server + webapp)
# Der Server lädt apps/server/.env, sonst die Root-.env.development.
# Fehlt beides, startet der Prozess trotzdem und nutzt die Shell-Umgebung.
pnpm dev
```

## Umgebungsvariablen

Vorlagen: `.env.development.example` (lokal), `apps/server/.env.example` (Server/Railway), `apps/webapp/.env.production.example` (Webapp). Keine Secrets ins Repo.

| Variable | Default | Wirkung |
|---|---|---|
| `CORS_ALLOWED_ORIGINS` | in Development `localhost:5173` und `:3000`, in Production leer (blockt öffentliche Origins) | Kommagetrennte Origins. |
| `CORS_ALLOW_ORB_LOCAL` | in Production `false`, sonst `true` | `true`/`1` erlaubt `http(s)://*.orb.local` mit Credentials; `false`/`0` verbietet es. |
| `COOKIE_SECURE` | `true` wenn `NODE_ENV=production`, sonst `false` | Secure-Flag des Refresh-Cookies. Für `http://localhost` auf `false` setzen, sonst speichert der Browser das Cookie nicht. |
| `COOKIE_SAMESITE` | `lax` | `lax`, `strict` oder `none`. `none` braucht Secure; ohne Secure fällt der Wert auf `lax` zurück. |
| `AUTH_RATE_LIMIT_MAX` | `10` | Requests pro IP auf `/auth/*`. |
| `AUTH_RATE_LIMIT_WINDOW_MS` | `900000` (15 min) | Fenster des Auth-Rate-Limits. |
| `AUTH_RATE_LIMIT_DISABLED` | aus | `1` schaltet jeden Limiter aus `createRateLimiter` ab, auch `/auth`. |
| `TRUST_PROXY` | aus | `1` (Hop-Anzahl) oder `true`. Hinter nginx setzen, sonst teilen sich alle Requests einen Rate-Limit-Topf. |
| `VITE_STRIPE_PUBLISHABLE_KEY` | leer | Leer: Checkout ohne Zahlungsbutton, kein Stripe-Fehler. |
| `VITE_VAPID_PUBLIC_KEY` | leer | Leer: kein Push-Button, keine Push-Fehlermeldung. |

## Spec-Pack

Siehe `docs/superpowers/` für die komplette Plan-Roadmap:
- 10 ADRs
- 50+ Pläne über 9 Wellen
- 4 Design-Files (Sitemap, Userflows, Wireframes, Komponenten-Referenz)

## Wellen-Roadmap

- **Welle 0:** Setup (Server + Webapp + Shared Skeletons)
- **Welle 1:** Foundation (DB, Auth, Workers, Cache, Crypto)
- **Welle 2:** Domain-Module (User, Catalog, Order, Marketing, Notifications)
- **Welle 3:** Realtime (Socket.io, Workers, Events)
- **Welle 4-6:** Webapp-Shell, Consumer/Producer-Pages, Admin/Marketing
- **Welle 7:** Daten-Migration
- **Welle 8:** Cutover + Hardening

## Lizenz

Proprietary — © WIRtschaft GmbH
