---
name: release-readiness
description: >
  Pre-release / pre-deploy go/no-go: changelog draft, env checklist, migrations,
  smoke tests, rollback. Use when: (1) the user asks for a deploy check or
  release readiness; (2) before shipping, especially with migrations or env
  changes; (3) the user runs /release-readiness or /release-train.
  Never deploys by itself.
---

# Release Readiness

Produce a go/no-go for the current branch (default vs `main`).
**Do not deploy** unless the user explicitly asks after the report.

## Process

1. `git log main..HEAD --oneline` and `git diff main...HEAD --stat`
2. Bucket: app / api / infra / docs-only
3. Flag risky paths: migrations, auth, env, deploy configs
4. Check secrets: no `.env` or tokens in the diff
5. Migrations: order, idempotence, rollback
6. Env: new vars vs `.env.example`
7. Smoke list for the services the diff actually touches
8. Rollback SHA

## Output

```markdown
# Release Readiness — <branch> → <env> — <date>

## Verdict
GO / GO WITH CAUTION / NO-GO

## Change summary
## Quality gates
| Gate | Status | Notes |
|------|--------|-------|
## Migrations
## Env / config
## Smoke plan
- [ ] …
## Rollback
## Changelog draft
## Blockers
```

End with `--- REPORT COMPLETE — deploy requires explicit user GO ---`.
