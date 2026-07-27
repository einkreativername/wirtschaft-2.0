#!/usr/bin/env bash
#
# scripts/db-restore.sh — Backup wiederherstellen (Welle #D.3)
#
# ⚠️ ACHTUNG: Überschreibt ALLE Daten in der Ziel-DB!
#
# Verwendung:
#   ./scripts/db-restore.sh                                    # neuestes Backup
#   ./scripts/db-restore.sh backups/backup-2026-07-27-2239.sql.gz
#   CONFIRM=yes ./scripts/db-restore.sh backups/backup-foo.sql.gz  # ohne Prompt

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

# .env laden
if [ -f "$PROJECT_DIR/apps/server/.env" ]; then
  set -a
  . "$PROJECT_DIR/apps/server/.env"
  set +a
fi

if [ -z "${DATABASE_URL:-}" ]; then
  echo "ERROR: DATABASE_URL nicht gesetzt" >&2
  exit 1
fi

# Backup-File: Argument oder neuestes
if [ $# -ge 1 ]; then
  BACKUP_FILE="$1"
else
  BACKUP_DIR="${PROJECT_DIR}/backups"
  BACKUP_FILE=$(ls -t "$BACKUP_DIR"/backup-*.sql.gz 2>/dev/null | head -1 || echo "")
  if [ -z "$BACKUP_FILE" ]; then
    echo "ERROR: Kein Backup gefunden in $BACKUP_DIR" >&2
    exit 1
  fi
fi

if [ ! -f "$BACKUP_FILE" ]; then
  echo "ERROR: Backup-File nicht gefunden: $BACKUP_FILE" >&2
  exit 1
fi

SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
echo "ℹ️  Backup: $BACKUP_FILE ($SIZE)"
echo "ℹ️  Ziel-DB: $DATABASE_URL"

# Safety-Confirmation
if [ "${CONFIRM:-}" != "yes" ]; then
  echo ""
  echo "⚠️  ACHTUNG: Dies überschreibt ALLE Daten in der Ziel-DB!"
  echo "    Drücke Ctrl+C zum Abbrechen, oder Enter zum Fortfahren..."
  read -r
fi

# Schema aus URL extrahieren
DB_URL_NO_SCHEMA="${DATABASE_URL%%\?*}"
DB_SCHEMA=$(echo "$DATABASE_URL" | sed -n 's/.*schema=\([^&]*\).*/\1/p')
DB_SCHEMA_ARG=""
if [ -n "$DB_SCHEMA" ]; then
  DB_SCHEMA_ARG="--schema=$DB_SCHEMA"
fi

echo "[$(date -u +%FT%TZ)] Restore startet..."

# Decompress + psql in einer Pipe
if gunzip -c "$BACKUP_FILE" | psql "$DB_URL_NO_SCHEMA" $DB_SCHEMA_ARG -v ON_ERROR_STOP=1; then
  echo "[$(date -u +%FT%TZ)] ✅ Restore OK"
  exit 0
else
  echo "[$(date -u +%FT%TZ)] ❌ Restore FAILED" >&2
  exit 1
fi
