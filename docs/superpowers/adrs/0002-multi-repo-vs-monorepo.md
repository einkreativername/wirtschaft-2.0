# ADR-0002: Multi-Repo vs. Monorepo

- **Status:** Accepted (Rev1: 2026-07-23 — **Monorepo** statt Multi-Repo)
- **Datum Original:** 2026-07-23
- **Datum Rev1:** 2026-07-23 (gleicher Tag, nach erster Implementierungs-Erfahrung)
- **Kontext:** WIRtschaft 2.0 hat 3 logisch getrennte Komponenten: Backend (Server), Frontend (Webapp), Shared Code (Zod-Contracts/Types).

## Context

Drei Repos vs. ein Monorepo (pnpm-Workspaces) — welche Struktur für die neue Codebasis?

## Decision (Rev1: 2026-07-23)

**Monorepo mit pnpm-Workspaces** (1 Repo):

```
wirtschaft-2.0/
├── apps/
│   ├── server/         # Express + Drizzle + BullMQ + Socket.io
│   └── webapp/         # Vite + React 19 + TanStack + shadcn
├── packages/
│   └── shared/         # Zod-Contracts, Domain-Enums, E-Mail-Templates
├── docs/               # Spec-Pack (ADRs, Pläne, Design-Files, Analyse)
├── scripts/            # Setup + Quality-Scripts
└── .github/workflows/  # 1× CI (lint, typecheck, test, build)
```

GitHub-Repo: `einkreativername/wirtschaft-2.0`

## Rev1-Begründung (Switch von Multi-Repo zu Monorepo)

**Während der initialen Implementierung (Welle 0 / Plan 01) erkannt:**

1. **Solo-Entwickler-Kontext:** Sebi ist alleiniger Maintainer. Multi-Repo-Overhead (3× Git-Ops, 3× CI, 3× Permissions) bringt keinen Vorteil bei nur 1 Contributor.

2. **Atomic Refactors:** Zod-Contract-Änderung in `shared` muss sofort in `server` und `webapp` reflected werden. Mit pnpm-Workspaces ist das 1 Commit, mit Multi-Repo sind es 3 PRs + npm-Publish.

3. **Welle 7 Daten-Migration:** Migrations-Scripts brauchen Server+DB+Webapp-Zugriffe gleichzeitig. Monorepo ermöglicht Cross-Package-Scripts.

4. **Lexiclaw-Realität:** Lexiclaw ist effektiv auch ein Monorepo (Express+Vite+openclaw im selben Repo-Setup), Multi-Repo-Einteilung war nur Konvention.

5. **pnpm-Performance:** pnpm-Workspaces sind schnell genug, dass 3 separate Repos keinen Performance-Vorteil bringen.

6. **GitHub-Account-Limit:** Weniger Repos = weniger Permissions-Management.

## Consequences

### Positiv (Rev1)
- **1 Git-Operation pro PR** (Cross-Package-Änderungen in 1 Commit)
- **Atomare Type-Checks** über alle Packages (TS-Path-Aliase)
- **Shared als TS-Source** statt Build-Output (schnellere Iteration, keine Build-Step-Latenz)
- **1 CI-Pipeline** (pnpm-Matrix pro Package)
- **Weniger Repo-Permissions** für Service-Tokens (Railway, Vercel, Supabase)
- **Einfacheres Cross-Reference** zwischen Code und Spec-Pack (alles in 1 Repo)

### Negativ (Rev1)
- **Größeres Repo-Clone** (alle Packages + docs + scripts)
- **Komplexere CI** (aber pnpm-Cache macht das wett)
- **Deployment-Trennung** muss via `pnpm --filter` erfolgen (Railway-CLI `pnpm --filter @wirtschaft/server start`)

### Mitigations
- **pnpm --filter** für selektive Scripts (z.B. `pnpm --filter @wirtschaft/webapp build`)
- **CI-Matrix** statt CI-pro-Package (spart Compute-Time)
- **CODEOWNERS-File** für zukünftige Team-Mitglieder (optional)
- **Turbo.json** für Build-Cache (optional, kann später kommen)

## Alternatives Considered (bleibt)

### Multi-Repo (Rev0)
- 3 separate Repos: `wirtschaft-shared`, `wirtschaft-server`, `wirtschaft-webapp`
- Vorteile: Klare Trennung, unabhängige Deployments
- Nachteile: 3× Git-Ops, Versions-Sync-Overhead, Cross-Repo-Pain
- **Verworfen in Rev1**, weil Solo-Entwickler keinen Trennungs-Benefit hat

### npm-Workspaces
- Eingebaut, kein Extra-Tool
- Nachteile: weniger Features als pnpm, langsamer
- **Verworfen**, weil pnpm Standard für Monorepos

## Layout-Details

### Root `package.json`
```json
{
  "name": "wirtschaft-2.0",
  "private": true,
  "packageManager": "pnpm@10.30.0",
  "scripts": {
    "build": "pnpm -r build",
    "dev": "pnpm -r --parallel dev",
    "test": "pnpm -r test",
    "lint": "pnpm -r lint",
    "typecheck": "pnpm -r typecheck"
  }
}
```

### `pnpm-workspace.yaml`
```yaml
packages:
  - "apps/*"
  - "packages/*"
```

### `tsconfig.base.json` (Root)
- Gemeinsame Compiler-Options
- Path-Aliase: `@wirtschaft/shared` → `./packages/shared/src/index.ts`

### Per-Package `package.json`
- Eigenes `name` (`@wirtschaft/server`, `@wirtschaft/webapp`, `@wirtschaft/shared`)
- `workspace:*` für interne Dependencies
- Eigene `scripts` (build, dev, test, lint, typecheck)

## Notes

- Lexiclaw nutzt effektiv Monorepo (alles in 1 Repo-Setup)
- DigitalDorf nutzt Multi-Repo, aber als Team-Setup mit mehreren Contributorn
- Solo-Entwickler-Realität spricht klar für Monorepo

## Status Updates

- **2026-07-23 (Original):** Accepted (Multi-Repo)
- **2026-07-23 (Rev1, gleicher Tag):** Accepted (Monorepo) — nach erster Implementierung in Welle 0 / Plan 01 revidiert
