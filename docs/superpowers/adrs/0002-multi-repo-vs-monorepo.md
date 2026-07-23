# ADR-0002: Multi-Repo vs. Monorepo

- **Status:** Accepted
- **Datum:** 2026-07-23
- **Kontext:** WIRtschaft 2.0 hat 3 logisch getrennte Komponenten: Backend (Server), Frontend (Webapp), Shared Code (Zod-Contracts/Types).

## Context

Drei Repos vs. ein Monorepo (pnpm/npm-Workspaces) — welche Struktur für die neue Codebasis?

## Decision

**Multi-Repo** (3 separate Repositories):
- `einkreativername/wirtschaft-shared`
- `einkreativername/wirtschaft-server`
- `einkreativername/wirtschaft-webapp`

Plus `einkreativername/wirtschaft-2.0` als Root-Repo für Docs/CI (kein Build).

## Consequences

### Positiv
- Server deployt unabhängig von Webapp (Railway vs. Vercel)
- Shared-Code wird sauber versioniert (kein zirkulärer Import)
- Domain-Modul-Tests können server-only laufen (kein Webapp-Build)
- CI pro Repo: weniger Kontext, schnellere Pipelines
- Klare Verantwortlichkeiten pro Repo

### Negativ
- 3 Git-Operations pro PR (statt 1)
- Versions-Synchronisation nötig (server ↔ shared)
- Mehr Setup-Aufwand initial

### Mitigations
- `wirtschaft-shared` als `^1.0.0` in server+webapp, semver-diszipliniert
- Renovate-Bot für Dependency-Updates
- Cross-Repo-PRs über GitHub-Issues mit Referenz

## Alternatives Considered

### Monorepo (pnpm-Workspaces)
- Ein Repo, `pnpm-workspace.yaml`, alle Packages nebeneinander
- Vorteile: ein PR, atomare Cross-Package-Changes
- Nachteile: größeres Repo, komplexere CI, schwerer für Greenfield-Iteration
- **Verworfen**, weil Greenfield von klarer Trennung profitiert

### npm-Workspaces (Monorepo)
- Eingebaut, kein Extra-Tool
- Nachteile: weniger Features als pnpm, langsamer
- **Verworfen**, weil pnpm Standard für Multi-Package-Setups

## Notes

- Lexiclaw nutzt Multi-Repo (server/, webapp/, openclaw/, shared/)
- DigitalDorf nutzt Multi-Repo (digitaldorf-server, digitaldorf-ui, etc.)
- Beide Referenzen bestätigen Multi-Repo-Pattern

## Status Update

- 2026-07-23: Accepted (Multi-Repo)
