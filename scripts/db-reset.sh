#!/usr/bin/env bash
# db-reset.sh — Setzt die lokale Dev-DB zurück
#
# Verwendung:
#   bash scripts/db-reset.sh
#
# Voraussetzungen:
#   - docker compose läuft (docker compose up -d)
#   - postgres-Container ist healthy

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_ok()   { echo -e "${GREEN}✅${NC} $1"; }
log_warn() { echo -e "${YELLOW}⚠️ ${NC} $1"; }
log_err()  { echo -e "${RED}❌${NC} $1"; }

# Check ob docker compose läuft (v1 und v2 kompatibel)
DOCKER_COMPOSE_CMD="docker compose"
if ! command -v docker >/dev/null 2>&1; then
  log_err "docker nicht installiert"
  exit 1
fi
if ! docker compose version >/dev/null 2>&1; then
  DOCKER_COMPOSE_CMD="docker-compose"
fi

if ! $DOCKER_COMPOSE_CMD ps postgres 2>/dev/null | grep -q "Up"; then
  log_err "postgres-Container läuft nicht. Starte mit: $DOCKER_COMPOSE_CMD up -d"
  exit 1
fi

# Bestätigung
log_warn "ACHTUNG: Alle Daten im wirtschaft2-Schema werden gelöscht!"
read -p "Fortfahren? [y/N] " CONFIRM
if [[ "$CONFIRM" != "y" && "$CONFIRM" != "Y" ]]; then
  log_ok "Abgebrochen."
  exit 0
fi

# Schema droppen + neu erstellen
$DOCKER_COMPOSE_CMD exec -T postgres psql -U wirtschaft -d wirtschaft_dev <<'SQL'
DROP SCHEMA IF EXISTS wirtschaft2 CASCADE;
CREATE SCHEMA wirtschaft2 AUTHORIZATION wirtschaft;
GRANT ALL ON SCHEMA wirtschaft2 TO wirtschaft;
ALTER ROLE wirtschaft SET search_path TO wirtschaft2, public;
SQL

if [[ $? -eq 0 ]]; then
  log_ok "DB zurückgesetzt (Schema: wirtschaft2)"
else
  log_err "DB-Reset fehlgeschlagen"
  exit 1
fi
