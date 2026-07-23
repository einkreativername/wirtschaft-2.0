# Welle 8 Spec: Cutover + Hardening

> **Status:** Draft | **Dauer:** 1 Woche
> **Ziel:** Production-Cutover, 1.0 → Read-Only, Monitoring, Backup, Runbooks.

## Scope

| # | Plan | Aufwand |
|---|---|---|
| 1 | DNS-Cutover (Vercel + Railway) | 0.5 Tage |
| 2 | 1.0-Server auf Read-Only-Modus | 0.5 Tage |
| 3 | Monitoring (Sentry + Prometheus + Grafana) | 1 Tag |
| 4 | Backup-Strategy (Supabase-Snapshots) | 0.5 Tage |
| 5 | Runbook + Incident-Response | 1 Tag |
| 6 | Post-Cutover-Monitoring (7 Tage) | 5 Tage (passiv) |

**Total: 3-4 Tage aktiv + 7 Tage Beobachtung**

## Architektur

```
docs/runbooks/
├── incident-response.md        # Top-5-Probleme + Eskalation
├── deployment.md               # Deploy-Workflow
├── rollback.md                  # Wie man rollbackt
├── database-recovery.md        # Wie man DB wiederherstellt
└── secrets-rotation.md          # JWT/ENCRYPTION-Key-Rotation
```

## Cutover-Plan

**T-7 Tage:** Welle 7 Validation PASSED auf Staging
**T-3 Tage:** Kommunikation an User (in-app banner)
**T-1 Tag:** Wartungs-Fenster ankündigen
**T-0 (Cutover):**
1. 2.0-Server auf Production deployen
2. DNS-Cutover
3. 1.0-Server auf Read-Only setzen
4. Monitoring-Check
**T+1 Tag bis T+7:** Monitoring, Bugfixes, Rollback-Readiness
**T+30 Tage:** 1.0-Tabellen droppen

## Definition of Done

- [ ] DNS-Cutover durchgeführt
- [ ] 1.0-Server Read-Only
- [ ] Sentry eingerichtet + funktioniert
- [ ] Prometheus-Metrics + Grafana-Dashboard
- [ ] Backup-Strategy: tägliche Supabase-Snapshots
- [ ] 5 Runbooks geschrieben
- [ ] 7-Tage-Monitoring-Plan aktiv
- [ ] 1.0-Tabellen bleiben 30 Tage als Read-Only
