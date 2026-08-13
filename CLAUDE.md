# CLAUDE.md

WIRtschaft 2.0. Produktspezifika stehen in `AGENTS.md` — hier nicht verdoppeln.

## Zuerst lesen

1. `AGENTS.md` (Setup, Layout, Style, Tests, Security, Spec-Workflow)
2. `docs/superpowers/adrs/` vor Architektur-Entscheidungen
3. aktuelle Welle unter `docs/superpowers/specs/` und `docs/superpowers/plans/`

## Agent-Toolkit (aus claude-init)

| Bedarf | Wo |
|---|---|
| Feature planen | `/feature-spec` |
| Feature bauen | `/new-feature` |
| Sicher refactorn | `/refactor-safe` |
| UI prüfen | `/ui-audit` (greift für `apps/webapp/**`) |
| Diff reviewen | Agent `code-reviewer` oder `/review-changes` |
| Security | Agent `security-reviewer` |
| Deploy-Check | `/release-readiness` → `/release-train` oder `/deploy-smoke` |
| Nächste Welle | `/continue-wave` oder Workflow `wirtschaft-welle` |

Rules: `.claude/rules/docs-belegpflicht.md`, `.claude/rules/frontend-ui.md`.  
Hook: `.claude/hooks/protect-sensitive-files.sh` blockt `.env*`, Secrets, Lockfiles, `.git/`.

## Capability-Reihenfolge

`packages/shared` (Zod/Enums) → `apps/server` (Schema, Route, Service, Tests) → `apps/webapp` → Docs. Nicht invertieren.

Nicht ad hoc portieren: 1.0-Code nur über ADR/Welle. Unspecified → ADR-Draft, nicht unilaterale Architektur.
