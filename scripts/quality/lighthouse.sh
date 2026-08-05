#!/usr/bin/env bash
# lighthouse.sh — Lighthouse-Audit gegen lokales Preview-Build
#
# Usage:
#   bash scripts/quality/lighthouse.sh                              # default: http://127.0.0.1:4173/
#   bash scripts/quality/lighthouse.sh https://staging.wirtschaft.knaux.eu
#   bash scripts/quality/lighthouse.sh http://127.0.0.1:4173/ 90   # min Performance = 90 (default)
#
# Exit-Codes:
#   0 = alle Kategorien ≥ Threshold
#   1 = eine Kategorie unter Threshold
#   2 = Fehler beim Audit (kein Chrome, Server nicht erreichbar, ...)
#
# CI-Integration (DevOps #D.5): kann in GitHub Actions gegen Staging-URL laufen.
# Welle 9 #9.5: Production-Targets (Vercel-CDN) sind realistisch 90+ auf allen Kategorien.
# Preview-Server (Vite) hat hohen TTFB → Performance niedriger.

set -euo pipefail

URL="${1:-http://127.0.0.1:4173/}"
THRESHOLD="${2:-90}"
OUTPUT_DIR="${LIGHTHOUSE_OUTPUT_DIR:-/tmp/lighthouse-reports}"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_pass() { echo -e "${GREEN}✅ PASS${NC}: $1"; }
log_fail() { echo -e "${RED}❌ FAIL${NC}: $1"; }
log_warn() { echo -e "${YELLOW}⚠️  WARN${NC}: $1"; }

# Chrome-Pfad (macOS Standard-Installation)
CHROME="${CHROME_PATH:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
if [ ! -x "$CHROME" ]; then
  log_fail "Chrome nicht gefunden: $CHROME"
  log_warn "Setze CHROME_PATH oder installiere Google Chrome"
  exit 2
fi

# Server-Erreichbarkeit prüfen
if ! curl -sf -o /dev/null --max-time 5 "$URL"; then
  log_fail "Server nicht erreichbar: $URL"
  log_warn "Starte vorher: cd apps/webapp && pnpm build && pnpm preview &"
  exit 2
fi

mkdir -p "$OUTPUT_DIR"
REPORT_BASE="$OUTPUT_DIR/lighthouse-$(date +%Y%m%d-%H%M%S)"

echo "════════════════════════════════════════════════════════════"
echo "  Lighthouse-Audit"
echo "════════════════════════════════════════════════════════════"
echo "  URL:       $URL"
echo "  Threshold: $THRESHOLD"
echo "  Reports:   ${REPORT_BASE}.{html,json}"
echo

cd "$(dirname "$0")/../.."  # Repo-Root

# Audit mit PWA + Accessibility + Best-Practices + SEO + Performance
"$CHROME" \
  --headless --no-sandbox --disable-dev-shm-usage \
  --version >/dev/null  # Smoke-Test

cd apps/webapp
CHROME_PATH="$CHROME" npx lighthouse "$URL" \
  --output=json --output=html \
  --output-path="$REPORT_BASE" \
  --chrome-flags="--headless --no-sandbox --disable-dev-shm-usage" \
  --form-factor=desktop \
  --screenEmulation.disabled \
  --throttling.cpuSlowdownMultiplier=1 \
  --quiet

# lighthouse-cli fügt .report.html/.report.json an --output-path an
HTML_REPORT="${REPORT_BASE}.report.html"
JSON_REPORT="${REPORT_BASE}.report.json"
if [ ! -f "$JSON_REPORT" ]; then
  log_fail "Lighthouse-Report wurde nicht erstellt"
  exit 2
fi

# Score-Auswertung
SCORES=$(cat "$JSON_REPORT" | python3 -c "
import json, sys
d = json.load(sys.stdin)
for k, v in d['categories'].items():
    print(f\"{k}={int((v.get('score') or 0) * 100)}\")
")

echo "Scores:"
echo "$SCORES" | while IFS='=' read -r cat score; do
  if [ "$score" -ge "$THRESHOLD" ]; then
    log_pass "$cat: $score"
  else
    log_fail "$cat: $score (Threshold: $THRESHOLD)"
  fi
done

# Exit-Code
FAILED=$(echo "$SCORES" | awk -F= -v t="$THRESHOLD" '$2 < t {print $1}')
if [ -n "$FAILED" ]; then
  echo
  log_fail "Folgende Kategorien unter Threshold ($THRESHOLD): $FAILED"
  echo "  HTML-Report: $HTML_REPORT"
  exit 1
fi

echo
log_pass "Alle Kategorien ≥ $THRESHOLD"
echo "  HTML-Report: $HTML_REPORT"
echo "  JSON-Report: $JSON_REPORT"
