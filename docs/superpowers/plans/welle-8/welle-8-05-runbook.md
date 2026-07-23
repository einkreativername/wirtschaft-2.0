# Welle 8 Plan 05: Runbook + Incident-Response

> **Status:** Draft | **Aufwand:** 1 Tag

## Goal

5 Runbooks für Top-5-Incidents, Eskalations-Pfad dokumentiert.

## Files

- Create: `docs/runbooks/incident-response.md` (Master-Runbook)
- Create: `docs/runbooks/deployment.md`
- Create: `docs/runbooks/rollback.md`
- Create: `docs/runbooks/database-recovery.md`
- Create: `docs/runbooks/secrets-rotation.md`
- Create: `docs/runbooks/scaling.md`

## incident-response.md (Master)

```markdown
# Incident-Response-Master

## Eskalations-Pfad

| Severity | Beschreibung | Response-Time | Eskalation |
|---|---|---|---|
| P0 (Critical) | Komplett down, Datenverlust | 15 min | Sebi direkt |
| P1 (High) | Feature broken, Workaround existiert | 1h | On-Call |
| P2 (Medium) | Minor bug, nicht-blocking | 4h | Backlog |
| P3 (Low) | Cosmetic | Next Sprint | Backlog |

## On-Call-Rotation

- Primary: Sebi
- Backup: Lexiclaw-Agent (falls Bot-Layer)

## Top-5-Incidents (siehe spezifische Runbooks)

1. [Server-Down](#server-down)
2. [DB-Verbindung verloren](#db-verbindung-verloren)
3. [Stripe-Webhook-Fehler](#stripe-webhook-fehler)
4. [Worker-Queue-steckt](#worker-queue-steckt)
5. [Sentry-Spike](#sentry-spike)

## Server-Down

**Symptome:** Health-Check returns 500 oder timeout, Sentry-Alarm "ECONNREFUSED"

**Diagnose:**
1. `railway status --service wirtschaft-server`
2. `railway logs --service wirtschaft-server --tail 100`
3. `curl -I https://api.knaux.eu/wirtschaft/health`

**Fix:**
- Restart: `railway restart --service wirtschaft-server`
- Rollback (wenn Restart nicht hilft): siehe rollback.md
```

## deployment.md

```markdown
# Deployment-Workflow

## Voraussetzungen
- Git als `einkreativername` konfiguriert
- Alle Quality-Gates grün
- Conventional Commit
- PR reviewed + approved

## Schritte

1. **Bump Version:** `npm version patch|minor|major`
2. **Build:** `npm run build`
3. **Tests:** `npm test` (Coverage ≥ Ziel)
4. **Tag:** `git tag v0.x.y && git push --tags`
5. **GitHub-Actions:** CI baut Docker-Image
6. **Railway:** Auto-Deploy on tag
7. **Smoke-Test:** `curl https://api.knaux.eu/wirtschaft/health`
8. **Monitor:** Grafana-Dashboard 30min beobachten

## Rollback (wenn Smoke-Test fails)

Siehe rollback.md
```

## rollback.md

```markdown
# Rollback-Workflow

## Wann rollbacken?

- Smoke-Test fails nach Deploy
- Error-Rate > 5% in ersten 30min
- Critical-Feature broken

## Schritte

1. **Server-Rollback:** 
   - Railway-Dashboard → Deployments → Previous-Version → "Redeploy"
   - ODER: `railway up --service wirtschaft-server --rollback`
2. **DB-Rollback (nur wenn DB-Migration schief):**
   - `psql $DATABASE_URL -f migrations/rollback_<migration>.sql`
3. **DNS-Cutback (nur bei großem Issue):**
   - DNS-Provider: CNAME zurück auf 1.0-Server
4. **Communication:** Sentry-Issue + Status-Page

## Zeit-Budget
- Server-Rollback: 5min
- DB-Rollback: 30min
- DNS-Cutback: 5-10min (TTL)
```

## database-recovery.md

```markdown
# DB-Recovery-Workflow

## Wann?

- Korrupte Daten
- Versehentliches DROP/DELETE
- Hardware-Failure

## Schritte

1. **Identify Recovery-Point**
   - Logs prüfen (`grep "DELETE FROM" /var/log/postgresql/`)
   - Sentry-Issue-Timeline
2. **Restore from Backup**
   - Latest: `aws s3 cp s3://wirtschaft-backups/daily/wirtschaft2_backup_YYYYMMDD_HHMMSS.sql.gz /tmp/`
   - Decompress: `gunzip /tmp/wirtschaft2_backup_*.sql.gz`
3. **Restore to DB**
   - `psql $DATABASE_URL < /tmp/wirtschaft2_backup_*.sql`
4. **Verify**
   - Row-Counts
   - Smoke-Test (Login + Browse + Cart)
5. **Apply WAL-Archives** (für PIT-Recovery)
   - `pg_restore --target=time '2026-07-23 14:00:00'`
```

## secrets-rotation.md

```markdown
# Secrets-Rotation

## JWT_SECRET

1. Generate: `openssl rand -base64 32`
2. Update Railway: `railway variables set JWT_SECRET=<new>`
3. **Multi-Secret-Lookup aktiv:** Server akzeptiert altes + neues Secret
4. Wait 24h (alle Access-Tokens erneuert)
5. Update JWT_SECRET_PREVIOUS mit altem Secret
6. Generate neuen JWT_SECRET

## ENCRYPTION_KEY

1. Generate: `openssl rand -base64 32`
2. Update Railway
3. **Re-Encryption-Script:** Re-encrypt all rows with old key → new key
4. Verify: sample-decryption of 10 rows
```

## scaling.md

```markdown
# Scaling-Strategie

## Vertical-Scale (mehr CPU/RAM)

- Railway: Service-Plan upgraden
- Trigger: CPU > 70% über 5min

## Horizontal-Scale (mehr Instanzen)

- Server: `railway scale --service wirtschaft-server --replicas 3`
- Webapp: Vercel auto-scaling (konfigurieren)
- Workers: Separate Service mit eigener Replica-Anzahl
- Redis: Stays single (Pub/Sub-Backbone)

## Database-Scale

- Supabase: Connection-Pool-Size erhöhen
- Trigger: Connection-Utilization > 80%
- Long-term: Read-Replica für Analytics-Queries
```

## Definition of Done

- [ ] 6 Runbooks geschrieben
- [ ] Eskalations-Pfad dokumentiert
- [ ] On-Call-Rotation klar
- [ ] Top-5-Incidents abgedeckt
- [ ] Deployment + Rollback + Recovery getestet
- [ ] All Quality-Gates PASSED
