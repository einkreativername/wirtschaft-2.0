---
name: openclaw-ops
description: >
  Diagnose and recover an OpenClaw gateway (crash-loop, dual state,
  Telegram 409/poller, Railway SSH, openclaw.json SoT). Use when the
  user mentions gateway, openclaw, crash-loop, poller, clawdbot,
  "gateway tot", or runs /openclaw-ops. Diagnose first; mutate only
  after an explicit GO.
---

# OpenClaw ops

Read-only diagnosis first. Do not restart, redeploy, or edit `openclaw.json` until the user says GO.

## Detect the stack

Look for, in this order: `deploy/openclaw.json`, `openclaw.json`, `railway.toml`, a `lexiclaw-gateway` / `*gateway*` service, runtime dir hints (`OPENCLAW_STATE_DIR`, `/data/auth/openclaw`, `/app/openclaw`).

If nothing gateway-like exists, say so and stop.

## Diagnose (always)

Run what exists; skip the rest. Quote command output, do not invent status.

1. Local: `openclaw status` / `openclaw doctor` / `openclaw health` if the CLI is on `PATH`.
2. Railway: `railway status`, `railway service status`, last `railway logs` for the gateway service (tail, not a full dump).
3. State dir: one live dir, not two. Dual `/data/auth/openclaw` vs `/app/openclaw` or leftover `~/.openclaw` next to a container is a crash cause.
4. Config SoT: `deploy/openclaw.json` in the **main** app repo. Runtime character files live in `lexiclaw-openclaw-runtime` if that repo is present. Do not treat template/backup JSON as live.
5. Telegram: **one poller per bot token**. 409 / `terminated by other getUpdates` = second poller.
6. Health: process up, recent logs without restart loops. Gateway often has no `/health` — use logs + Railway restart count.
7. Keys: ignore `_lexiclaw*` / unknown keys that have previously crashed the gateway. Do not add them back.

## Report

```markdown
# OpenClaw ops — <date>

## Verdict
HEALTHY / DEGRADED / DOWN

## Evidence
- state dir:
- poller:
- last error:
- SoT file:

## Likely cause
…

## Fix plan (not executed)
1. …
```

End with `--- DIAGNOSIS COMPLETE — mutate requires explicit GO ---`.

## If the user says GO

Do the smallest fix that matches the cause. Prefer: stop the extra poller → pin one state dir → restore SoT JSON → restart one service. Then re-run the diagnose list and give a rollback SHA / previous deploy.
