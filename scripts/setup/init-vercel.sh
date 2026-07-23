#!/usr/bin/env bash
# init-vercel.sh — Erstellt Vercel-Project für wirtschaft-webapp
#
# Voraussetzungen:
#   - Vercel CLI installiert (npm i -g vercel)
#   - VERCEL_TOKEN env (oder vercel login)
#   - Vercel-Scope 'knaux' verfügbar
#
# Usage: bash scripts/setup/init-vercel.sh

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_ok()   { echo -e "${GREEN}✅${NC} $1"; }
log_warn() { echo -e "${YELLOW}⚠️ ${NC} $1"; }
log_err()  { echo -e "${RED}❌${NC} $1"; }

# ── Pre-flight ─────────────────────────────────────────────────────
if ! command -v vercel &>/dev/null; then
  log_err "Vercel CLI nicht installiert. Install: npm i -g vercel"
  exit 1
fi

if [[ -z "${VERCEL_TOKEN:-}" ]] && ! vercel whoami &>/dev/null; then
  log_err "Nicht eingeloggt. Führe aus: vercel login --scope knaux"
  exit 1
fi

# ── Project-Erstellung ───────────────────────────────────────────
PROJECT_NAME="wirtschaft-webapp"
SCOPE="knaux"

if vercel ls --scope "$SCOPE" --token "${VERCEL_TOKEN:-}" 2>/dev/null | grep -q "$PROJECT_NAME"; then
  log_warn "Vercel-Projekt '$PROJECT_NAME' existiert bereits"
else
  vercel link --scope "$SCOPE" --yes --token "${VERCEL_TOKEN:-}" <<EOF
$PROJECT_NAME
EOF
  log_ok "Vercel-Projekt '$PROJECT_NAME' verlinkt"
fi

# ── Env-Vars ──────────────────────────────────────────────────────
echo
echo "── Env-Vars (Platzhalter) ──"

ENV_VARS=(
  "VITE_API_URL:https://api.knaux.eu/wirtschaft"
  "VITE_APP_URL:https://wirtschaft.knaux.eu"
  "VITE_GOOGLE_OAUTH_CLIENT_ID:REPLACE_WITH_GOOGLE_OAUTH_CLIENT_ID"
  "NODE_ENV:production"
)

for VAR_ENTRY in "${ENV_VARS[@]}"; do
  VAR_NAME="${VAR_ENTRY%%:*}"
  VAR_VALUE="${VAR_ENTRY#*:}"

  if vercel env ls --scope "$SCOPE" --token "${VERCEL_TOKEN:-}" 2>/dev/null | grep -q "$VAR_NAME"; then
    log_warn "$VAR_NAME bereits gesetzt"
  else
    vercel env add "$VAR_NAME" production --scope "$SCOPE" --token "${VERCEL_TOKEN:-}" <<< "$VAR_VALUE" 2>&1 || log_warn "$VAR_NAME konnte nicht gesetzt werden"
  fi
done

# ── Custom-Domain ────────────────────────────────────────────────
echo
echo "── Custom-Domain (manuell via Dashboard) ──"
log_warn "Custom-Domain wirtschaft.knaux.eu muss manuell im Vercel-Dashboard gesetzt werden"
log_warn "DNS-Record (CNAME): wirtschaft.knaux.eu → cname.vercel-dns.com"

# ── Git-Integration ──────────────────────────────────────────────
echo
echo "── Git-Integration (manuell) ──"
log_warn "GitHub-Repo wirtschaft-webapp muss manuell mit Vercel verknüpft werden"
log_warn "Auto-Deploy: main → production"

# ── Zusammenfassung ───────────────────────────────────────────────
echo
echo "════════════════════════════════════════════════════════════"
echo "  Vercel-Setup abgeschlossen!"
echo "════════════════════════════════════════════════════════════"
echo
echo "TODO (manuell):"
echo "  1. VITE_GOOGLE_OAUTH_CLIENT_ID aus Google-Cloud-Console setzen"
echo "  2. Custom-Domain wirtschaft.knaux.eu in Vercel-Dashboard"
echo "  3. DNS CNAME-Record: wirtschaft.knaux.eu → cname.vercel-dns.com"
echo "  4. GitHub-Repo wirtschaft-webapp verknüpfen"
echo "  5. SSL-Zertifikat automatisch (Vercel managed)"
echo
