# Welle 8 Plan 04: Backup-Strategy (Supabase-Snapshots)

> **Status:** Draft | **Aufwand:** 0.5 Tage

## Goal

Tägliche automatisierte Supabase-Snapshots + 30-Tage-Retention + Disaster-Recovery-Plan.

## Backup-Plan

**Frequency:**
- Täglich: Full-Snapshot (3 AM UTC, low-traffic)
- Stündlich: WAL-Archive (point-in-time-recovery)

**Retention:**
- Daily: 30 Tage
- Weekly: 90 Tage
- Monthly: 1 Jahr

**Storage:**
- Supabase-Storage (S3-Backend)
- Separate Bucket: `wirtschaft-backups`
- Verschlüsselt at rest

## Automation

**Supabase-Built-in:** Point-in-Time-Recovery ist bereits in Production-Plan enthalten.

**Custom-Snapshot-Script:**
```bash
# scripts/backup/daily-snapshot.sh
#!/usr/bin/env bash
set -euo pipefail

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="wirtschaft2_backup_${TIMESTAMP}.sql.gz"

# 1. pg_dump
pg_dump "$DATABASE_URL" | gzip > "/tmp/$BACKUP_FILE"

# 2. Upload to S3
aws s3 cp "/tmp/$BACKUP_FILE" "s3://wirtschaft-backups/daily/$BACKUP_FILE"

# 3. Cleanup old backups (older than 30 days)
aws s3 ls s3://wirtschaft-backups/daily/ | \
  awk '{print $4}' | \
  while read file; do
    file_date=$(echo "$file" | grep -oE '[0-9]{8}' | head -1)
    if [[ -n "$file_date" ]]; then
      age_days=$(( ( $(date +%s) - $(date -d "$file_date" +%s) ) / 86400 ))
      if [[ $age_days -gt 30 ]]; then
        aws s3 rm "s3://wirtschaft-backups/daily/$file"
      fi
    fi
  done

# 4. Cleanup local
rm "/tmp/$BACKUP_FILE"

echo "✅ Backup complete: $BACKUP_FILE"
```

**Cron:**
```
# /etc/cron.d/wirtschaft-backup
0 3 * * * /opt/lexiclaw/scripts/backup/daily-snapshot.sh >> /var/log/wirtschaft-backup.log 2>&1
```

## Disaster-Recovery-Plan

**RTO (Recovery Time Objective):** 4 Stunden
**RPO (Recovery Point Objective):** 1 Stunde (WAL-Archive)

**Recovery-Steps:**
1. Identify point-in-time
2. Restore from latest backup
3. Apply WAL-Archives bis Ziel-Zeit
4. Verify data integrity
5. Update DATABASE_URL falls nötig
6. Restart Server
7. Smoke-Test

## Tests

- `tests/backup/restore.test.ts`: Backup → Restore-Cycle grün
- Monthly DR-Drill (1× pro Monat, manuell)

## Definition of Done

- [ ] Tägliche Snapshots automatisiert
- [ ] 30-Tage-Retention
- [ ] S3-Storage verschlüsselt
- [ ] Disaster-Recovery-Runbook geschrieben
- [ ] All Quality-Gates PASSED
