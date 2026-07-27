#!/usr/bin/env bash
#
# scripts/db-backup.sh — Tägliche DB-Snapshots (Welle #D.3)
#
# Verwendung:
#   ./scripts/db-backup.sh                  # → backup-YYYY-MM-DD-HHMM.sql.gz in ./backups/
#   BACKUP_KEEP=14 ./scripts/db-backup.sh  # behält 14 Tage (default: 7)
#   BACKUP_DIR=/tmp/backups ./scripts/db-backup.sh
#
# Cron-Setup (täglich 03:00):
#   0 3 * * * /opt/wirtschaft-2.0/scripts/db-backup.sh >> /var/log/db-backup.log 2>&1
#
# Voraussetzungen:
#   - DATABASE_URL in .env (oder Shell-Env)
#   - pg_dump installiert (oder Docker-Fallback)
#   - gzip installiert
#
# Railway-spezifisch:
#   - Auf Railway: pg_dump + DATABASE_URL aus Service-Variables
#   - Output nach Railway-Volume mounten
#   - Retention 7 Tage reicht für Production (länger via S3-Backup)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

# .env laden falls vorhanden
if [ -f "$PROJECT_DIR/apps/server/.env" ]; then
  set -a
  . "$PROJECT_DIR/apps/server/.env"
  set +a
fi

# Config
BACKUP_DIR="${BACKUP_DIR:-$PROJECT_DIR/backups}"
BACKUP_KEEP="${BACKUP_KEEP:-7}"
TIMESTAMP="$(date +%Y-%m-%d-%H%M)"
BACKUP_FILE="$BACKUP_DIR/backup-$TIMESTAMP.sql"
BACKUP_GZ="$BACKUP_FILE.gz"

mkdir -p "$BACKUP_DIR"

if [ -z "${DATABASE_URL:-}" ]; then
  echo "[$(date -u +%FT%TZ)] ERROR: DATABASE_URL nicht gesetzt" >&2
  exit 1
fi

# Schema aus URL extrahieren (pg_dump versteht ?schema= nicht direkt)
DB_URL_NO_SCHEMA="${DATABASE_URL%%\?*}"
DB_SCHEMA=$(echo "$DATABASE_URL" | sed -n 's/.*schema=\([^&]*\).*/\1/p')

echo "[$(date -u +%FT%TZ)] Starting backup to $BACKUP_GZ"

# Build pg_dump args
PG_DUMP_ARGS=(
  --no-owner
  --no-privileges
  --clean
  --if-exists
  --format=plain
)
if [ -n "$DB_SCHEMA" ]; then
  PG_DUMP_ARGS+=(--schema="$DB_SCHEMA")
fi

# Try local pg_dump first
BACKUP_SUCCESS=0
if pg_dump "$DB_URL_NO_SCHEMA" "${PG_DUMP_ARGS[@]}" 2>/dev/null | gzip -9 > "$BACKUP_GZ"; then
  if [ -s "$BACKUP_GZ" ]; then
    BACKUP_SUCCESS=1
  fi
fi

# Fallback: Docker postgres:16 wenn local pg_dump failed (version mismatch)
if [ "$BACKUP_SUCCESS" -eq 0 ] && command -v docker >/dev/null 2>&1; then
  echo "[$(date -u +%FT%TZ)] ℹ️  Local pg_dump fehlgeschlagen — Fallback via Docker postgres:16"
  DOCKER_NETWORK="${DOCKER_NETWORK:-wirtschaft-net}"
  rm -f "$BACKUP_GZ"
  if docker run --rm --network "$DOCKER_NETWORK" postgres:16-alpine \
      pg_dump "$DB_URL_NO_SCHEMA" "${PG_DUMP_ARGS[@]}" 2>/dev/null | gzip -9 > "$BACKUP_GZ"; then
    if [ -s "$BACKUP_GZ" ]; then
      BACKUP_SUCCESS=1
    fi
  fi
fi

# Erfolg prüfen
if [ "$BACKUP_SUCCESS" -eq 0 ] || [ ! -s "$BACKUP_GZ" ]; then
  echo "[$(date -u +%FT%TZ)] ❌ Backup FAILED" >&2
  rm -f "$BACKUP_GZ"
  exit 1
fi

SIZE=$(du -h "$BACKUP_GZ" | cut -f1)
echo "[$(date -u +%FT%TZ)] ✅ Backup OK: $BACKUP_GZ ($SIZE)"

# Retention: alte Backups löschen
DELETED=$(find "$BACKUP_DIR" -name "backup-*.sql.gz" -mtime +$BACKUP_KEEP -delete -print 2>/dev/null | wc -l | tr -d ' ')
if [ "${DELETED:-0}" -gt 0 ]; then
  echo "[$(date -u +%FT%TZ)] 🗑️  $DELETED alte Backups gelöscht (>$BACKUP_KEEP Tage)"
fi

# Optional: Upload zu S3
if [ -n "${BACKUP_S3_BUCKET:-}" ] && command -v aws >/dev/null 2>&1; then
  echo "[$(date -u +%FT%TZ)] ☁️  Uploading to s3://$BACKUP_S3_BUCKET/"
  aws s3 cp "$BACKUP_GZ" "s3://$BACKUP_S3_BUCKET/$(basename "$BACKUP_GZ")" \
    --storage-class STANDARD_IA
fi

exit 0
