---
name: deploy-smoke
description: >
  Post-deploy / pre-deploy smoke: Railway status, Vercel, health URLs,
  rollback SHA. Use when the user asks for deploy check, smoke, go-live,
  railway/vercel health, or runs /deploy-smoke. Never deploys by itself.
---

# Deploy smoke

Report only. Do not `railway up` / `vercel --prod` unless the user already said to deploy after reading a GO.

## Detect

- Railway: `railway.toml`, `railway.json`, or a linked project (`railway status`)
- Vercel: `vercel.json` or `apps/*/vercel.json`
- Health: `/health`, `/health/ready`, or the URL in `AGENTS.md` / `CLAUDE.md`
- Docker: `docker compose ps` if `docker-compose.yml` exists and the user is talking local

## Checks

1. `git rev-parse --short HEAD` and whether the working tree is dirty (dirty + prod deploy = stop)
2. Railway: service list, last deploy status, restart loop?
3. HTTP: GET health URLs, print status code only
4. Vercel: last production deploy if `vercel ls` works
5. Migrations in the diff vs default branch → call out apply order, do not run them here

Skip tools that are not installed or not linked. Do not guess URLs.

## Output

```markdown
# Deploy smoke — <repo> — <sha> — <date>

## Verdict
GO / GO WITH CAUTION / NO-GO

## Evidence
| Check | Status | Notes |
## Rollback
<previous sha or deploy id>
## Blockers
```

If this is a pre-deploy request, also point at `/release-readiness`.
