#!/usr/bin/env bash
# init-supabase-schemas.sh — Erstellt wirtschaft2 + wirtschaft2_dev Schemas in Supabase
#
# Voraussetzungen:
#   - psql installiert
#   - DATABASE_URL in .env (Supabase-Connection-String)
#   - Service-Role-Key (nicht Anon-Key!) hat volle DDL-Rechte
#
# Usage: bash scripts/setup/init-supabase-schemas.sh

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_ok()   { echo -e "${GREEN}✅${NC} $1"; }
log_warn() { echo -e "${YELLOW}⚠️ ${NC} $1"; }
log_err()  { echo -e "${RED}❌${NC} $1"; }

# ── Pre-flight ─────────────────────────────────────────────────────
if [[ -z "${DATABASE_URL:-}" ]]; then
  if [[ -f .env ]]; then
    export $(grep -v '^#' .env | xargs)
  fi
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  log_err "DATABASE_URL nicht gesetzt. Setze in .env oder als Env-Var"
  exit 1
fi

log_ok "DATABASE_URL gefunden"

# ── Schema-Erstellung ──────────────────────────────────────────────
SCHEMAS=("wirtschaft2_dev" "wirtschaft2")

for SCHEMA in "${SCHEMAS[@]}"; do
  echo
  echo "── Schema: $SCHEMA ──"

  # Prüfe ob Schema existiert
  EXISTS=$(psql "$DATABASE_URL" -tAc "SELECT 1 FROM information_schema.schemata WHERE schema_name = '$SCHEMA'" 2>/dev/null || echo "0")

  if [[ "$EXISTS" == "1" ]]; then
    log_warn "Schema '$SCHEMA' existiert bereits, skip"
  else
    psql "$DATABASE_URL" -c "CREATE SCHEMA IF NOT EXISTS $SCHEMA AUTHORIZATION postgres" 2>&1 | grep -v "already exists" || true
    log_ok "Schema '$SCHEMA' erstellt"
  fi

  # Extensions pro Schema
  psql "$DATABASE_URL" -c "CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\" SCHEMA $SCHEMA" 2>&1 | grep -v "already exists" || true
  psql "$DATABASE_URL" -c "CREATE EXTENSION IF NOT EXISTS \"pgcrypto\" SCHEMA $SCHEMA" 2>&1 | grep -v "already exists" || true
  psql "$DATABASE_URL" -c "CREATE EXTENSION IF NOT EXISTS \"citext\" SCHEMA $SCHEMA" 2>&1 | grep -v "already exists" || true
  log_ok "Extensions aktiviert in '$SCHEMA'"

  # Search-Path für Session setzen (für Migrationen)
  psql "$DATABASE_URL" -c "ALTER ROLE postgres SET search_path TO $SCHEMA, public" 2>&1 | grep -v "already" || true
  log_ok "search_path auf $SCHEMA gesetzt"
done

# ── Grants ────────────────────────────────────────────────────────
echo
echo "── Grants ──"

psql "$DATABASE_URL" -c "GRANT ALL ON SCHEMA wirtschaft2 TO postgres" 2>&1 | grep -v "already" || true
psql "$DATABASE_URL" -c "GRANT ALL ON SCHEMA wirtschaft2_dev TO postgres" 2>&1 | grep -v "already" || true
psql "$DATABASE_URL" -c "GRANT USAGE ON SCHEMA wirtschaft2 TO anon, authenticated, service_role" 2>&1 | grep -v "already" || true
psql "$DATABASE_URL" -c "GRANT USAGE ON SCHEMA wirtschaft2_dev TO anon, authenticated, service_role" 2>&1 | grep -v "already" || true
log_ok "Grants gesetzt"

# ── Verifikation ──────────────────────────────────────────────────
echo
echo "── Verifikation ──"

psql "$DATABASE_URL" -c "SELECT schema_name FROM information_schema.schemata WHERE schema_name IN ('wirtschaft2', 'wirtschaft2_dev') ORDER BY schema_name"
psql "$DATABASE_URL" -c "SELECT extname, extnamespace::regnamespace AS schema FROM pg_extension WHERE extname IN ('uuid-ossp', 'pgcrypto', 'citext')"

echo
echo "════════════════════════════════════════════════════════════"
echo "  Supabase-Schemas bereit!"
echo "════════════════════════════════════════════════════════════"
echo
echo "Verwendung in wirtschaft-server/.env:"
echo "  DATABASE_URL=postgres://...?schema=wirtschaft2_dev  (dev)"
echo "  DATABASE_URL=postgres://...?schema=wirtschaft2      (prod)"
echo
echo "Nächste Schritte:"
echo "  1. bash scripts/setup/init-railway.sh"
echo "  2. bash scripts/setup/init-vercel.sh"
echo "  3. Welle 0 Plan 01 abarbeiten"
echo
