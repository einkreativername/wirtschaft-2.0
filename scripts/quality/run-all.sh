#!/usr/bin/env bash
# run-all.sh — Führt alle Quality-Gates aus
#
# Usage: bash scripts/quality/run-all.sh
#
# Gates:
#   1. Lint (ESLint)
#   2. Typecheck (tsc --noEmit)
#   3. Tests (vitest run)
#   4. Coverage (coverage-gate.sh)
#   5. Build (tsc / vite build)
#   6. Security (npm audit)
#   7. Conventional Commits (letzte Commits)

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_pass() { echo -e "${GREEN}✅ PASS${NC}: $1"; }
log_fail() { echo -e "${RED}❌ FAIL${NC}: $1"; }
log_warn() { echo -e "${YELLOW}⚠️  WARN${NC}: $1"; }

TOTAL_GATES=0
PASSED_GATES=0
FAILED_GATES=0

run_gate() {
  local GATE_NAME="$1"
  local GATE_CMD="$2"

  TOTAL_GATES=$((TOTAL_GATES + 1))
  echo
  echo "── Gate $TOTAL_GATES: $GATE_NAME ──"

  if eval "$GATE_CMD"; then
    log_pass "$GATE_NAME"
    PASSED_GATES=$((PASSED_GATES + 1))
  else
    log_fail "$GATE_NAME"
    FAILED_GATES=$((FAILED_GATES + 1))
  fi
}

echo "════════════════════════════════════════════════════════════"
echo "  Quality-Gate-Check (Alle)"
echo "════════════════════════════════════════════════════════════"

# Gate 1: Lint
run_gate "Lint (ESLint)" "npx eslint . --max-warnings=0"

# Gate 2: Typecheck
run_gate "Typecheck (tsc --noEmit)" "npx tsc --noEmit"

# Gate 3: Tests
run_gate "Unit-Tests (vitest run)" "npx vitest run"

# Gate 4: Coverage
if [[ -f scripts/quality/coverage-gate.sh ]]; then
  run_gate "Coverage (Domain-Specific)" "bash scripts/quality/coverage-gate.sh"
else
  log_warn "Coverage-Gate-Script nicht gefunden, skip"
fi

# Gate 5: Build
if [[ -f "package.json" ]] && grep -q '"build"' package.json; then
  run_gate "Build" "npm run build"
fi

# Gate 6: Security
if command -v npm &>/dev/null; then
  TOTAL_GATES=$((TOTAL_GATES + 1))
  echo
  echo "── Gate $TOTAL_GATES: Security (npm audit) ──"
  if npm audit --audit-level=high 2>&1 | grep -q "0 vulnerabilities"; then
    log_pass "Security: 0 high-severity Vulnerabilities"
    PASSED_GATES=$((PASSED_GATES + 1))
  else
    log_warn "Security: Vulnerabilities gefunden (Details: npm audit)"
    FAILED_GATES=$((FAILED_GATES + 1))
  fi
fi

# Gate 7: Conventional Commits
if command -v git &>/dev/null; then
  TOTAL_GATES=$((TOTAL_GATES + 1))
  echo
  echo "── Gate $TOTAL_GATES: Conventional Commits (letzte 5) ──"
  RECENT_COMMITS=$(git log --oneline -5 2>/dev/null || echo "")
  if [[ -z "$RECENT_COMMITS" ]]; then
    log_warn "Keine Commits gefunden, skip"
  else
    BAD_COMMITS=$(echo "$RECENT_COMMITS" | grep -vE "^[a-f0-9]+ (feat|fix|chore|docs|style|refactor|perf|test|build|ci|revert)(\(.+\))?: " || true)
    if [[ -z "$BAD_COMMITS" ]]; then
      log_pass "Alle letzten 5 Commits folgen Conventional-Commits-Standard"
      PASSED_GATES=$((PASSED_GATES + 1))
    else
      log_warn "Commits ohne Conventional-Format:"
      echo "$BAD_COMMITS"
      FAILED_GATES=$((FAILED_GATES + 1))
    fi
  fi
fi

# ── Verdict ─────────────────────────────────────────────────────────
echo
echo "════════════════════════════════════════════════════════════"
echo "  Quality-Gate-Ergebnis"
echo "════════════════════════════════════════════════════════════"
echo "  Total:   $TOTAL_GATES"
echo "  Passed:  $PASSED_GATES"
echo "  Failed:  $FAILED_GATES"
echo

if [[ $FAILED_GATES -eq 0 ]]; then
  log_pass "Alle Quality-Gates PASSED — bereit für Commit"
  exit 0
else
  log_fail "$FAILED_GATES Gates FAILED — Fixes nötig vor Commit"
  exit 1
fi
