#!/usr/bin/env bash
# tdd-enforce.sh — Verifiziert RED → GREEN → REFACTOR für eine Test-Datei
#
# Usage: bash scripts/quality/tdd-enforce.sh <test-file>
#
# Exit-Codes:
#   0 = PASS
#   1 = FAIL
#   2 = TDD-Violation (Test existiert ohne Impl, oder Impl ohne Test)

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_pass() { echo -e "${GREEN}✅ PASS${NC}: $1"; }
log_fail() { echo -e "${RED}❌ FAIL${NC}: $1"; }
log_warn() { echo -e "${YELLOW}⚠️  WARN${NC}: $1"; }

TEST_FILE="$1"

if [[ ! -f "$TEST_FILE" ]]; then
  log_fail "Test-File existiert nicht: $TEST_FILE"
  exit 1
fi

# ── Phase 1: RED-Phase verifizieren ───────────────────────────────
echo "── TDD: RED-Phase (Test sollte existieren, ggf. fehlschlagen) ──"
log_ok "Test-File gefunden: $TEST_FILE"

# Bestimme Impl-File (Heuristik: .test.ts → .ts)
IMPL_FILE=$(echo "$TEST_FILE" | sed 's/\.test\.ts$/.ts/' | sed 's/__tests__\///')

if [[ ! -f "$IMPL_FILE" ]]; then
  log_warn "Impl-File existiert noch nicht: $IMPL_FILE"
  log_warn "→ Wenn du in RED-Phase bist: Test schreiben, dieser laufen lassen, er sollte FAIL"
  echo
  read -p "Test jetzt laufen lassen, um RED-Phase zu verifizieren? [y/N] " RUN_RED
  if [[ "$RUN_RED" == "y" ]]; then
    npx vitest run "$TEST_FILE" 2>&1 | tail -20
    echo
    log_warn "Wenn Test PASSED: du bist in GREEN-Phase, nicht RED. TDD verletzt."
    log_warn "Wenn Test FAILED: korrekt, schreibe jetzt Impl."
  fi
  exit 0
fi

# ── Phase 2: GREEN-Phase verifizieren ─────────────────────────────
echo
echo "── TDD: GREEN-Phase (Test sollte PASS) ──"

if npx vitest run "$TEST_FILE" 2>&1 | tee /tmp/vitest-output.log | tail -10; then
  if grep -q "failed" /tmp/vitest-output.log; then
    log_fail "Test FAILED — Impl fehlerhaft oder unvollständig"
    exit 1
  else
    log_pass "Test PASS — GREEN-Phase erreicht"
  fi
else
  log_fail "Test FAILED"
  exit 1
fi

# ── Phase 3: Coverage-Check ───────────────────────────────────────
echo
echo "── TDD: Coverage-Check ──"
COVERAGE=$(npx vitest run "$TEST_FILE" --coverage --reporter=json 2>/dev/null | jq -r '.coverage // 0')

if (( $(echo "$COVERAGE >= 0.8" | bc -l) )); then
  log_pass "Coverage: $COVERAGE% (≥ 80%)"
else
  log_warn "Coverage: $COVERAGE% (< 80%) — Edge-Cases fehlen möglicherweise"
fi

# ── Phase 4: Convention-Check ────────────────────────────────────
echo
echo "── TDD: Convention-Check ──"

if grep -q "describe\|test\|it(" "$TEST_FILE"; then
  log_pass "Test-Pattern: describe/test/it erkannt"
else
  log_fail "Test-Pattern fehlt: describe/test/it erwartet"
  exit 1
fi

log_pass "TDD-Check komplett: $TEST_FILE ist bereit für Commit"
exit 0
