# Welle 0 Spec: Setup

> **Status:** In Progress
> **Dauer:** 2-3 Tage
> **Ziel:** Alle Repos, CI, Supabase-Schemas, Railway/Vercel-Setup sind bereit, sodass ab Welle 1 nur noch Code geschrieben werden muss.

## Voraussetzungen

- [ ] Lexiclaw-Transfer-Kit verstanden (`lexiclaw/docs/digitaldorf-transfer/`)
- [ ] DigitalDorf-Pattern verstanden (`digitaldorf-server/src/modules/`)
- [ ] WIRtschaft 1.0 Codebase-Analyse gelesen
- [ ] 10 ADRs akzeptiert
- [ ] gh CLI installiert + als `einkreativername` authentifiziert
- [ ] Git-User korrekt: `einkreativername / sebi.bm57@gmail.com`
- [ ] Supabase-Projekt `rgugalgtcsdsztnqdgnj` ist aktiv
- [ ] Railway-Account mit `knaux`-Team-Zugang
- [ ] Vercel-Account mit `knaux`-Team-Zugang
- [ ] Google-Cloud-Console für OAuth-Client

## Scope

| Was | Wie | Wann |
|---|---|---|
| 4 GitHub-Repos erstellen | `init-repos.sh` | Tag 1 |
| 3 lokale Worktrees klonen | automatisch via init-repos.sh | Tag 1 |
| Branch-Protection aktivieren | automatisch via init-repos.sh | Tag 1 |
| Labels erstellen | automatisch via init-repos.sh | Tag 1 |
| 2 Supabase-Schemas (`wirtschaft2`, `wirtschaft2_dev`) | `init-supabase-schemas.sh` | Tag 1 |
| Extensions pro Schema | automatisch | Tag 1 |
| Railway-Projekt + 3 Services | `init-railway.sh` | Tag 1 |
| Railway-Env-Vars (Platzhalter) | automatisch | Tag 1 |
| Vercel-Projekt + Env-Vars | `init-vercel.sh` | Tag 2 |
| 3 Repo-Skeletons (package.json, tsconfig, eslint, .gitignore) | pro Repo: Welle-0-Plan 01 | Tag 2 |
| 3 CI-Workflows (lint, typecheck, test) | pro Repo: Welle-0-Plan 02 | Tag 2 |
| docker-compose.yml (Postgres+Redis) | wirtschaft-server: Welle-0-Plan 03 | Tag 2 |
| Custom-Domains konfigurieren | manuell via Vercel/Railway-Dashboard | Tag 3 |
| DNS-Records setzen | manuell via Domain-Provider | Tag 3 |

## Definition of Done

- [ ] Alle 4 Repos existieren auf GitHub (privat, mit `einkreativername` als Owner)
- [ ] Branch-Protection aktiv für `main` (Lint, Typecheck, Test required, 1 Review)
- [ ] Alle 16 Wellen-Labels + 6 Standard-Labels in jedem Repo
- [ ] 2 Supabase-Schemas `wirtschaft2` + `wirtschaft2_dev` existieren mit Extensions
- [ ] Railway-Projekt `wirtschaft-2-0` existiert mit 3 Services
- [ ] Vercel-Projekt `wirtschaft-webapp` existiert (Scope `knaux`)
- [ ] Jedes Repo hat `package.json`, `tsconfig.json`, `.eslintrc.json`, `.gitignore`
- [ ] Jedes Repo hat CI-Workflow für lint + typecheck + test
- [ ] `docker-compose.yml` läuft lokal: `docker-compose up -d` startet Postgres + Redis
- [ ] `wirtswirtschaft-shared` hat `package.json` mit Build-Script
- [ ] `npm install` in jedem Repo funktioniert ohne Fehler
- [ ] `npm run lint` in jedem Repo PASSED (auch mit leerer src/)

## Was NICHT in Welle 0

- ❌ Code (kommt ab Welle 1)
- ❌ Schema-Definitionen (kommen in Welle 1 mit Drizzle-Setup)
- ❌ Migrationen (kommen in Welle 1)
- ❌ Domain-Module (kommen in Welle 2)
- ❌ Worker (kommen in Welle 3)
- ❌ Webapp-Shell (kommt in Welle 4)

## Risiken

| Risiko | Mitigation |
|---|---|
| gh auth switch funktioniert nicht | manuell `gh auth login --user einkreativername` |
| Supabase-Service-Role-Key fehlt | .env-Doku in Plan 04, manuell via Dashboard |
| Railway-Token nicht in PATH | `railway login` interaktiv |
| Vercel-CLI verlangt interaktive Bestätigung | `VERCEL_TOKEN` env nutzen, automatisierter Flow |
| DNS-Provider nicht dokumentiert | Sebi muss manuell CNAME setzen (TODO-Liste) |

## Pläne in dieser Welle

| Plan | Zweck | Aufwand |
|---|---|---|
| `welle-0-01-repo-layout.md` | Skeleton pro Repo (package.json, tsconfig, eslint, gitignore) | 2h |
| `welle-0-02-ci-workflows.md` | GitHub-Actions pro Repo | 2h |
| `welle-0-03-docker-compose.md` | Lokales Postgres+Redis für Dev | 1h |
| `welle-0-04-supabase-config.md` | .env-Templates + Schema-Config | 1h |
| `welle-0-05-railway-vercel-config.md` | Deployment-Config-Files | 1h |

## Acceptance-Criteria

Nach Welle 0 muss ein neuer Dev ohne weitere Anleitung:
1. `git clone https://github.com/einkreativername/wirtschaft-server.git`
2. `cd wirtschaft-server && npm install`
3. `npm run lint && npm run typecheck && npm test`
4. → Alles grün
