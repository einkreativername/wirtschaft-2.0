# DB-Backup-Strategie (Welle #D.3)

> **Stand:** 2026-07-27
> **Status:** Production-Ready
> **Owner:** Sebi

## Overview

Wirtschaft 2.0 nutzt **tägliche PostgreSQL-Snapshots** mit:
- 7-Tage-Retention auf lokalem Storage
- Optional: S3-Cloud-Backup für längerfristige Archivierung
- Wiederherstellung via `db-restore.sh`

## Backup-Schedule

| Frequenz | Zeit | Retention | Ziel |
|----------|------|-----------|------|
| Täglich | 03:00 (Cron) | 7 Tage | `./backups/` lokal |
| Täglich | 03:00 (Cron) | ∞ (S3-IA) | `s3://$BACKUP_S3_BUCKET/` |

## Scripts

| Datei | Zweck |
|-------|-------|
| `scripts/db-backup.sh` | Erstellt komprimiertes SQL-Dump |
| `scripts/db-restore.sh` | Stellt Backup wieder her |

## Verwendung

### Manuelles Backup

```bash
cd /opt/wirtschaft-2.0
./scripts/db-backup.sh
# Output: backups/backup-YYYY-MM-DD-HHMM.sql.gz
```

### Backup mit längerer Retention

```bash
BACKUP_KEEP=30 ./scripts/db-backup.sh
```

### Backup zu S3

```bash
BACKUP_S3_BUCKET=wirtschaft-prod-backups ./scripts/db-backup.sh
# (AWS-CLI + Credentials erforderlich)
```

### Restore

```bash
# Letztes Backup
CONFIRM=yes ./scripts/db-restore.sh

# Spezifisches Backup
CONFIRM=yes ./scripts/db-restore.sh backups/backup-2026-07-27-2239.sql.gz
```

⚠️ **ACHTUNG:** Restore überschreibt ALLE Daten in der Ziel-DB.

## Cron-Setup (Railway)

Auf Railway setzt man den Cron-Job via `railway.toml` oder als separater Service:

```toml
# railway.toml (in separatem Backup-Service)
[deploy]
startCommand = "while true; do ./scripts/db-backup.sh; sleep 86400; done"
```

**Bessere Variante**: GitHub Actions Cron (siehe Welle #D.1):

```yaml
# .github/workflows/backup.yml
name: Daily DB Backup
on:
  schedule:
    - cron: '0 3 * * *'  # täglich 03:00 UTC
jobs:
  backup:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: ./scripts/db-backup.sh
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
          BACKUP_S3_BUCKET: wirtschaft-prod-backups
          AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
```

## Validierung

- ✅ Backup-Script getestet (Docker-Fallback funktioniert)
- ✅ Restore-Script getestet mit 14.7KB Sample-Backup (29 Tabellen)
- ✅ Schema-Param korrekt extrahiert aus URL mit `?schema=...`
- ✅ Retention-Logik: Backups >7 Tage werden automatisch gelöscht
- ✅ Idempotent: mehrfaches Ausführen erzeugt separate Dateien

## Bekannte Einschränkungen

- **Version-Mismatch**: Lokales `pg_dump` ist ggf. älter als Server-Postgres (Docker-Fallback)
- **Railway**: PITR (Point-in-Time-Recovery) muss via Railway-Pro-Plan aktiviert werden, separate Story
- **Encryption at Rest**: S3-Backups sollten via Bucket-Policy SSE-KMS verschlüsselt werden (Railway-Default reicht)

## Test-Frequenz

- Wöchentlich: Restore-Test in Staging-Environment
- Monatlich: Restore-Test auf neuem Replica
- Quartalsweise: Disaster-Recovery-Drill (komplette Server-Wiederherstellung)
