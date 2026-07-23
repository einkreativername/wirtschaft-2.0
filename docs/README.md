# WIRtschaft 2.0 — Spec-Pack

Vollständige Spezifikation für den Greenfield-Nachfolger von WIRtschaft 1.0.

## Struktur

```
docs/
├── superpowers/                          # Power-10x Workflow
│   ├── specs/welle-{0-8}/README.md      # Wellen-Specs
│   ├── plans/welle-{0-8}/welle-{N}-{NN}-{name}.md   # 50+ Pläne
│   ├── adrs/0001-0010-*.md              # Architecture Decision Records
│   └── issues/backlog.md                # 115 Issues
│
├── analysis/                             # 1.0-Codebase-Analyse
│   ├── CODEBASE-ANALYSIS-2026-07-23.md
│   └── ...
│
├── design/                               # Design-Files (Figma-Export)
│   ├── Wirtschaft-Sitemap.dc.html
│   ├── Wirtschaft-Userflows.dc.html
│   ├── Wirtschaft-Wireframes.dc.html
│   └── Wirtschaft-Komponenten-Referenz.dc.html
│
└── WIRTSCHAFT-2.0-NEUENTWICKLUNGSKONZEPT.md   # Greenfield-Konzept
```

## Wie lesen?

1. **Konzept:** `WIRTSCHAFT-2.0-NEUENTWICKLUNGSKONZEPT.md` (55KB)
2. **Codebase-Analyse:** `analysis/CODEBASE-ANALYSIS-2026-07-23.md` (46KB)
3. **Design:** `design/` öffnen im Browser (.dc.html = DesignComposer-Format)
4. **Architektur:** `superpowers/adrs/` (10 ADRs)
5. **Roadmap:** `superpowers/specs/` (9 Wellen-Specs)
6. **Implementation:** `superpowers/plans/` (50+ Pläne mit TDD-Steps)
7. **Issues:** `superpowers/issues/backlog.md` (115 GitHub-Issues)

## Scripts

```
scripts/
├── setup/        # init-repos, init-supabase-schemas, init-railway, init-vercel, init-issues
└── quality/      # run-all, tdd-enforce, coverage-gate, plan-validator
```

## Wellen-Roadmap

| Welle | Scope | Pläne | Issues |
|-------|-------|-------|--------|
| 0 | Setup (Repo-Skeleton) | 5 | 10 |
| 1 | Foundation (DB, Auth, Workers, Cache, Crypto) | 7 | 16 |
| 2 | Domain-Module | 11 | 21 |
| 3 | Realtime | 3 | 7 |
| 4 | Webapp-Shell | 5 | 13 |
| 5 | Consumer/Producer-Pages | 6 | 12 |
| 6 | Admin + Marketing + Public | 8 | 16 |
| 7 | Daten-Migration | 5 | 8 |
| 8 | Cutover + Hardening | 5 | 6 |

**Total:** 55 Pläne, 115 Issues, 9-13 Wochen Aufwand (Solo-Entwickler).
