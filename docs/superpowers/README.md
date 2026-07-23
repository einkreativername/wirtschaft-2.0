# WIRtschaft 2.0 — Spec-Pack für Implementation-Agents

> **Stand:** 2026-07-23
> **Zweck:** Spec-Driven-Development-Pack. Lies das hier ZUERST, bevor du irgendwas implementierst.
> **Skill:** `superpower-10x` ist im Spiel — alle 7 Phasen des Workflows (Brainstorm→Design→Plan→Execute→Debug→Quality→Finish) sind einzuhalten.

---

## 0. Wer du bist

Du bist ein **Implementation-Agent**. Du implementierst WIRtschaft 2.0 auf Basis dieses Spec-Packs. Du **erfindest nichts** — wenn etwas unklar ist, fragst du nach oder schreibst einen ADR-Draft. Du **führst die Pläne aus** und lieferst Tests + Code.

## 1. Was du liest (in dieser Reihenfolge)

| # | Dokument | Warum | Wann |
|---|---|---|---|
| 1 | `docs/analysis/CODEBASE-ANALYSIS-2026-07-23.md` | Ist-Stand WIRtschaft 1.0 verstehen | Vor Welle 0 |
| 2 | `docs/analysis/WIRTSCHAFT-2.0-NEUENTWICKLUNGSKONZEPT.md` | Soll-Architektur 2.0 verstehen | Vor Welle 0 |
| 3 | `docs/superpowers/README.md` (dieses Dokument) | Spec-Pack-Onboarding | Vor Welle 0 |
| 4 | `docs/superpowers/adrs/0001-*.md` bis `0010-*.md` | Die 10 Architektur-Entscheidungen | Vor Welle 0 |
| 5 | `docs/superpowers/specs/welle-{N}-*.md` | Spezifikation der aktuellen Welle | Vor Wellen-Start |
| 6 | `docs/superpowers/plans/welle-{N}-*.md` | Atomare Implementation-Pläne | Bei Implementation |
| 7 | `schema/drizzle/*.ts` | DB-Schema-Definitionen | Bei DB-Arbeit |
| 8 | `migrations/*.sql` | SQL-Migrationen | Bei DB-Arbeit |
| 9 | `scripts/setup/*.sh` | Setup-Scripts | Welle 0 |
| 10 | `scripts/quality/*.sh` | Quality-Gates | Vor jedem Commit |

## 2. Was du tust — der Workflow

```
┌─────────────────────────────────────────────────────────────┐
│  PHASE 1: SETUP (Welle 0)                                   │
│  → Lese Welle-0-Spec                                        │
│  → Führe scripts/setup/init-repos.sh aus                    │
│  → Verifiziere: alle 3 Repos existieren, CI grün            │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│  PHASE 2: IMPLEMENTATION (Welle 1-8)                        │
│  → Für jeden Plan in docs/superpowers/plans/welle-N/:       │
│     1. RED:   Schreibe Test (Test schlägt fehl)             │
│     2. GREEN: Schreibe minimalen Code (Test grün)           │
│     3. REFACTOR: Code putzen, Tests grün                    │
│     4. QUALITY: scripts/quality/run-all.sh                  │
│     5. COMMIT: Conventional Commits                         │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│  PHASE 3: FINISH (Wellenende)                               │
│  → Alle Tests grün, Quality-Gate ≥ 80                       │
│  → Coverage ≥ Ziel der Welle                                │
│  → PR erstellen mit Convention-Body                         │
│  → Spec.md Status: "In Progress" → "Complete"               │
└─────────────────────────────────────────────────────────────┘
```

## 3. Konventionen (nicht verhandelbar)

### 3.1 Commits (Conventional Commits)
```
feat(user): add JWT auth middleware
fix(catalog): handle duplicate offer error
chore(deps): bump drizzle-orm to 0.45
docs(specs): complete Welle-1-Foundation spec
test(auth): add refresh-token rotation test
refactor(order): extract state-machine to pure function
```

Scopes: `user`, `catalog`, `pickup`, `geo`, `order`, `marketing`, `analytics`, `notifications`, `admin`, `auth`, `db`, `realtime`, `worker`, `webapp`, `docs`, `test`, `chore`.

### 3.2 Branches
- `main` — Production-Ready
- `develop` — Integrations-Branch (optional)
- `feat/welle-{N}-{kebab-name}` — Feature-Branches pro Welle
- `fix/{kebab-name}` — Bugfixes
- `chore/{kebab-name}` — Maintenance

### 3.3 Files
- TypeScript: `*.ts` (nicht `.js` für neuen Code, außer in Lexiclaw-Pattern-Übernahme)
- Indent: 2 Spaces, Single Quotes, kein Semikolon am Zeilenende (oder mit — je nach ESLint-Config)
- Naming: `kebab-case` für Files, `PascalCase` für Components/Types, `camelCase` für Functions/Variables
- Imports: ESM (`import/export`), absolute Pfade via `@/`-Alias

### 3.4 Tests
- **RED-GREEN-REFACTOR** — IMMER
- Test-Files: `*.test.ts` neben dem Code (in `__tests__/`-Verzeichnis) ODER `*.spec.ts` in `tests/`
- Vitest (Server + Webapp), Playwright (E2E)
- Coverage-Ziel: 70% global, 90% Auth/Order/Payment, 95% Distance

### 3.5 Errors
- Niemals `any` (außer explizit kommentiert)
- Niemals `console.log` in Production-Code (nutze `logger.*`)
- Errors als typisierte Klassen: `class OfferServiceError extends Error { code: 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION' | 'DISABLED' }`

## 4. Was du NICHT tust

| ❌ Nicht | ✅ Stattdessen |
|---|---|
| Code ohne Test schreiben | TDD: Test zuerst |
| Architektur-Entscheidungen eigenmächtig ändern | ADR-Draft schreiben, User fragen |
| Boilerplate per Copy-Paste | Snippet aus `templates/` nutzen |
| 1.0-Code direkt portieren | Pattern verstehen, dann Domain-spezifisch schreiben |
| OpenClaw/AI-Bot bauen | Bewusst weggelassen (siehe ADR-0006) |
| 4 Landing-Pages bauen | EINE Landing (siehe ADR-0007) |
| 5 Map-Versionen bauen | EINE Map (siehe ADR-0008) |
| Municipal-Dashboard bauen | Stub nur (siehe ADR-0005) |
| Production deployen ohne Quality-Gate | Quality-Gate ist Gate, nicht Vorschlag |

## 5. Tooling (welche Scripts du nutzt)

| Script | Zweck | Wann |
|---|---|---|
| `scripts/setup/init-repos.sh` | Erstellt 3 GitHub-Repos + CI | Welle 0 |
| `scripts/setup/init-supabase-schemas.sh` | Erstellt `wirtschaft2` + `wirtschaft2_dev` Schemas | Welle 0 |
| `scripts/setup/init-railway.sh` | Railway-Services anlegen | Welle 0 |
| `scripts/setup/init-vercel.sh` | Vercel-Project anlegen | Welle 0 |
| `scripts/quality/tdd-enforce.sh` | Verifiziert RED→GREEN-REFACTOR | Vor jedem Commit |
| `scripts/quality/coverage-gate.sh` | Coverage ≥ Ziel | Vor jedem Commit |
| `scripts/quality/lint-gate.sh` | ESLint + Prettier | Vor jedem Commit |
| `scripts/quality/type-gate.sh` | TypeScript strict | Vor jedem Commit |
| `scripts/quality/run-all.sh` | Alle Quality-Gates | Vor PR |
| `scripts/ci/plan-validator.sh` | Validiert `docs/superpowers/plans/`-JSON | Welle-Setup |
| `scripts/ci/spec-drift.sh` | Verifiziert dass Code zur Spec passt | Welle-Setup |

## 6. Wellen-Plan

| Welle | Inhalt | Spec | Pläne | Status |
|---|---|---|---|---|
| 0 | Repo-Setup, CI, docker-compose, Supabase-Schemas, Railway/Vercel | `specs/welle-0-setup.md` | `plans/welle-0-*.md` | ⏳ |
| 1 | Foundation (Bucket 02 DB, 09 Crypto, 01 Auth, 06 API-Helpers, 03 Workers, 04 Cache, 05 Uploads) | `specs/welle-1-foundation.md` | `plans/welle-1-{01..09}-*.md` | ⏳ |
| 2 | Domain-Module (user, catalog, pickup, geo, order, marketing, notifications) | `specs/welle-2-domain.md` | `plans/welle-2-{01..08}-*.md` | ⏳ |
| 3 | Realtime + Worker | `specs/welle-3-realtime.md` | `plans/welle-3-*.md` | ⏳ |
| 4 | Webapp-Shell + Auth | `specs/welle-4-webapp-shell.md` | `plans/welle-4-*.md` | ⏳ |
| 5 | Webapp Consumer/Producer-Pages | `specs/welle-5-webapp-pages.md` | `plans/welle-5-*.md` | ⏳ |
| 6 | Webapp Admin/Marketing + Analytics | `specs/welle-6-admin-marketing.md` | `plans/welle-6-*.md` | ⏳ |
| 7 | Datenmigration (1.0 → 2.0) | `specs/welle-7-migration.md` | `plans/welle-7-*.md` | ⏳ |
| 8 | Cutover + Hardening | `specs/welle-8-cutover.md` | `plans/welle-8-*.md` | ⏳ |

## 7. Definition of Done (pro Welle)

Eine Welle ist **erst dann fertig**, wenn:

- [ ] Alle atomaren Pläne in `plans/welle-{N}-*.md` haben Status ✅
- [ ] Alle Tests grün (`npm test` + `npm run test:e2e:critical`)
- [ ] Coverage ≥ Welle-Ziel (default 70%, in Spec definiert)
- [ ] Quality-Gates alle PASSED
- [ ] Spec.md Status von "In Progress" auf "Complete" gesetzt
- [ ] ADR-Status (falls neue Entscheidung) auf "Accepted"
- [ ] Conventional Commits (Squash-Merge in main)
- [ ] PR-Description verweist auf Spec.md + Pläne

## 8. Eskalations-Protokoll

Wenn etwas unklar ist:
1. **Erst ADR-0001 bis 0010 lesen** — wahrscheinlich schon beantwortet
2. **Dann Spec der aktuellen Welle lesen** — Spec definiert Scope
3. **Dann Plan-Datei der aktuellen Task lesen** — Plan hat Acceptance-Criteria
4. **Wenn immer noch unklar:** Spec-Update schreiben, User fragen
5. **Niemals:** Code schreiben + User hinterher korrigieren lassen

## 9. Erste Schritte (Konkret für Tag 1)

```bash
# 1. Clone alle 3 Repos (nach init-repos.sh)
cd /Users/sk/Projects
git clone https://github.com/einkreativername/wirtschaft-server.git
git clone https://github.com/einkreativername/wirtschaft-webapp.git
git clone https://github.com/einkreativername/wirtschaft-shared.git

# 2. Welle-0-Spec lesen
cat wirtschaft-2.0/docs/superpowers/specs/welle-0-setup.md

# 3. Welle-0-Pläne lesen
ls wirtschaft-2.0/docs/superpowers/plans/welle-0-*.md

# 4. Setup-Script laufen lassen
bash wirtschaft-2.0/scripts/setup/init-repos.sh
bash wirtschaft-2.0/scripts/setup/init-supabase-schemas.sh

# 5. Welle-0-Plan 01 (Repo-Layout) abarbeiten
# → Befolge atomare Steps in plans/welle-0-01-repo-layout.md

# 6. Vor erstem Commit: Quality-Gates
bash scripts/quality/run-all.sh
```

## 10. Kontakt-Informationen

| Wer | Wofür |
|---|---|
| User (Sebi) | Architektur-Entscheidungen, ADRs, Eskalation |
| ADRs | Die 10 Entscheidungen sind hier dokumentiert |
| Pläne | Atomare Steps + Tests + Acceptance-Criteria |
| Snippets | Lexiclaw Transfer-Kit (`lexiclaw/docs/digitaldorf-transfer/snippets/`) |
| DigitalDorf | Live-Referenz (`digitaldorf-server/src/modules/wirtschaft/`) |

---

**Du bist bereit. Lies Spec für Welle 0, führe Plans aus, frage bei Unklarheiten.**
