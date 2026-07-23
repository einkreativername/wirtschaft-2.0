#!/usr/bin/env bash
# init-railway.sh — Erstellt Railway-Projekt + Services für wirtschaft-server
#
# Voraussetzungen:
#   - Railway CLI installiert (brew install railway oder npm i -g @railway/cli)
#   - railway login (oder RAILWAY_TOKEN env)
#
# Usage: bash scripts/setup/init-railway.sh

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_ok()   { echo -e "${GREEN}✅${NC} $1"; }
log_warn() { echo -e "${YELLOW}⚠️ ${NC} $1"; }
log_err()  { echo -e "${RED}❌${NC} $1"; }

# ── Pre-flight ─────────────────────────────────────────────────────
if ! command -v railway &>/dev/null; then
  log_err "Railway CLI nicht installiert. Install: npm i -g @railway/cli"
  exit 1
fi

if ! railway whoami &>/dev/null; then
  log_err "Nicht eingeloggt. Führe aus: railway login"
  exit 1
fi

# ── Projekt-Erstellung ───────────────────────────────────────────
PROJECT_NAME="wirtschaft-2-0"

if railway status &>/dev/null; then
  log_warn "Bereits in Railway-Projekt: $(railway status --json 2>/dev/null | jq -r '.name // "unknown"')"
  read -p "Trotzdem fortfahren? [y/N] " CONTINUE
  if [[ "$CONTUE" != "y" ]]; then exit 1; fi
else
  log_ok "Erstelle Railway-Projekt: $PROJECT_NAME"
  railway init --name "$PROJECT_NAME" 2>&1 || log_warn "Projekt konnte nicht erstellt werden (ggf. manuell im Dashboard)"
fi

# ── Services ──────────────────────────────────────────────────────
echo
echo "── Services ──"

SERVICES=(
  "wirtschaft-server:Express-API + Workers (Hauptservice):3001"
  "wirtschaft-postgres:Supabase-Connection (extern):5432"
  "wirtschaft-redis:Redis (BullMQ + Pub/Sub):6379"
)

for SERVICE_ENTRY in "${SERVICES[@]}"; do
  SERVICE_NAME="${SERVICE_ENTRY%%:*}"
  SERVICE_DESC="${SERVICE_ENTRY#*:}"

  if railway service show "$SERVICE_NAME" &>/dev/null; then
    log_warn "Service '$SERVICE_NAME' existiert bereits"
  else
    railway add --service "$SERVICE_NAME" 2>&1 | grep -v "already" || log_warn "Service '$SERVICE_NAME' konnte nicht erstellt werden"
  fi
done

# ── Env-Vars (Platzhalter) ───────────────────────────────────────
echo
echo "── Env-Vars (Platzhalter — Sebi muss Werte setzen) ──"

ENV_VARS=(
  "NODE_ENV:production"
  "PORT:3001"
  "DATABASE_URL:postgres://REPLACE_WITH_SUPABASE_URL?schema=wirtschaft2"
  "REDIS_URL:redis://REPLACE_WITH_INTERNAL_REDIS_URL:6379"
  "JWT_SECRET:REPLACE_WITH_OPENSSL_RAND_BASE64_32"
  "JWT_REFRESH_SECRET:REPLACE_WITH_OPENSSL_RAND_BASE64_32"
  "ENCRYPTION_KEY:REPLACE_WITH_OPENSSL_RAND_BASE64_32"
  "CORS_ORIGIN:https://wirtschaft.knaux.eu"
  "SERVICE_TOKEN:REPLACE_WITH_RANDOM_TOKEN"
  "LOG_LEVEL:info"
)

for VAR_ENTRY in "${ENV_VARS[@]}"; do
  VAR_NAME="${VAR_ENTRY%%:*}"
  VAR_VALUE="${VAR_ENTRY#*:}"

  if railway variables --service wirtschaft-server --kv "$VAR_NAME" &>/dev/null; then
    log_warn "$VAR_NAME bereits gesetzt"
  else
    railway variables --service wirtschaft-server set "$VAR_NAME=$VAR_VALUE" 2>&1 || log_warn "$VAR_NAME konnte nicht gesetzt werden"
  fi
done

# ── Custom-Domain ────────────────────────────────────────────────
echo
echo "── Custom-Domain (manuell via Dashboard) ──"
log_warn "Custom-Domain api.knaux.eu/wirtschaft muss manuell im Railway-Dashboard gesetzt werden"

# ── Zusammenfassung ───────────────────────────────────────────────
echo
echo "════════════════════════════════════════════════════════════"
echo "  Railway-Setup abgeschlossen!"
echo "════════════════════════════════════════════════════════════"
echo
echo "TODO (manuell):"
echo "  1. Supabase-URL in DATABASE_URL eintragen (Supabase-Dashboard)"
echo "  2. Interne Redis-URL in REDIS_URL eintragen"
echo "  3. Secrets generieren: openssl rand -base64 32"
echo "  4. Custom-Domain api.knaux.eu/wirtschaft setzen"
echo "  5. GitHub-Repo wirtschaft-server mit Railway-Service verknüpfen"
echo
