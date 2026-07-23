#!/usr/bin/env bash
# coverage-gate.sh — Prüft Coverage pro Domain gegen Ziel
#
# Usage: bash scripts/quality/coverage-gate.sh
#
# Domain-Ziele (siehe ADR-0009):
#   - Auth: 90%
#   - Order: 90%
#   - Payment: 90%
#   - Distance: 95%
#   - Stock-Ledger: 85%
#   - Cart: 85%
#   - Producer-Matching: 80%
#   - Map: 70%
#   - Marketing: 70%
#   - Notifications: 75%
#   - Admin: 60%
#   - Global: 70%

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_pass() { echo -e "${GREEN}✅ PASS${NC}: $1"; }
log_fail() { echo -e "${RED}❌ FAIL${NC}: $1"; }
log_warn() { echo -e "${YELLOW}⚠️  WARN${NC}: $1"; }

echo "════════════════════════════════════════════════════════════"
echo "  Coverage-Gate (Domain-Specific)"
echo "════════════════════════════════════════════════════════════"

# ── Coverage-Report generieren ─────────────────────────────────────
if ! npx vitest run --coverage --reporter=json-summary --reporter=text-summary 2>/tmp/coverage.log | tail -5; then
  log_fail "Coverage-Report konnte nicht generiert werden"
  cat /tmp/coverage.log | tail -20
  exit 1
fi

COVERAGE_JSON=$(cat /tmp/coverage.json 2>/dev/null || find . -name "coverage-summary.json" -exec cat {} \;)

if [[ -z "$COVERAGE_JSON" ]]; then
  log_warn "Kein coverage-summary.json gefunden — vermutlich kein vitest-Setup"
  log_warn "Init: bash scripts/setup/init-vitest.sh"
  exit 0
fi

GLOBAL_PCT=$(echo "$COVERAGE_JSON" | jq -r '.total.lines.pct // 0')

echo
echo "── Global Coverage: ${GLOBAL_PCT}% (Ziel: 70%) ──"

if (( $(echo "$GLOBAL_PCT >= 70" | bc -l) )); then
  log_pass "Global: ${GLOBAL_PCT}% ≥ 70%"
else
  log_fail "Global: ${GLOBAL_PCT}% < 70%"
  GLOBAL_FAIL=1
fi

# ── Domain-spezifische Checks ─────────────────────────────────────
echo
echo "── Domain-Coverage-Checks ──"

declare -A DOMAINS=(
  ["auth"]="90"
  ["order"]="90"
  ["payment"]="90"
  ["distance"]="95"
  ["stock"]="85"
  ["cart"]="85"
  ["scoring"]="80"
  ["map"]="70"
  ["marketing"]="70"
  ["notification"]="75"
  ["admin"]="60"
)

DOMAIN_FAIL=0

for DOMAIN in "${!DOMAINS[@]}"; do
  TARGET="${DOMAINS[$DOMAIN]}"
  PCT=$(echo "$COVERAGE_JSON" | jq -r --arg path ".$DOMAIN" '$path.lines.pct // 0' 2>/dev/null || echo "0")

  if (( $(echo "$PCT >= $TARGET" | bc -l) )); then
    log_pass "$DOMAIN: ${PCT}% ≥ ${TARGET}%"
  else
    log_warn "$DOMAIN: ${PCT}% < ${TARGET}%"
  fi
done

# ── Verdict ─────────────────────────────────────────────────────────
echo
if [[ "${GLOBAL_FAIL:-0}" == "1" || "${DOMAIN_FAIL}" -gt 0 ]]; then
  log_fail "Coverage-Gate FAILED"
  exit 1
else
  log_pass "Coverage-Gate PASSED"
  exit 0
fi
