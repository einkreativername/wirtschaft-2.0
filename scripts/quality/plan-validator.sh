#!/usr/bin/env bash
# plan-validator.sh — Validiert dass Pläne im docs/superpowers/plans/ dem Format entsprechen
#
# Usage: bash scripts/quality/plan-validator.sh
#
# Validiert:
#   - Jeder Plan hat: Status, Goal, Architecture, Tech-Stack, Tasks, Verification
#   - Jeder Task hat: Files (Create/Modify/Test), Steps (RED/GREEN/REFACTOR/COMMIT)
#   - Plan-Dateinamen folgen Schema: welle-{N}-{NN}-{name}.md

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_pass() { echo -e "${GREEN}✅ PASS${NC}: $1"; }
log_fail() { echo -e "${RED}❌ FAIL${NC}: $1"; }
log_warn() { echo -e "${YELLOW}⚠️  WARN${NC}: $1"; }

PLANS_DIR="docs/superpowers/plans"

if [[ ! -d "$PLANS_DIR" ]]; then
  log_fail "Plans-Dir nicht gefunden: $PLANS_DIR"
  exit 1
fi

echo "════════════════════════════════════════════════════════════"
echo "  Plan-Validator"
echo "════════════════════════════════════════════════════════════"

PLANS=$(find "$PLANS_DIR" -name "*.md" -type f | sort)
TOTAL_PLANS=0
PASSED_PLANS=0
FAILED_PLANS=0

for PLAN_FILE in $PLANS; do
  TOTAL_PLANS=$((TOTAL_PLANS + 1))
  echo
  echo "── Plan: $PLAN_FILE ──"

  # Dateinamen-Schema
  BASENAME=$(basename "$PLAN_FILE")
  if [[ ! "$BASENAME" =~ ^welle-[0-9]+-[0-9]+-[a-z0-9-]+\.md$ ]]; then
    log_fail "Dateinamen-Schema: erwartet welle-{N}-{NN}-{name}.md, gefunden: $BASENAME"
    FAILED_PLANS=$((FAILED_PLANS + 1))
    continue
  fi
  log_pass "Dateinamen-Schema"

  # Required Sections
  REQUIRED_SECTIONS=("Status" "Goal" "Architecture" "Tech Stack" "Task" "Verification")
  for SECTION in "${REQUIRED_SECTIONS[@]}"; do
    if grep -qi "## $SECTION\|^# .* $SECTION" "$PLAN_FILE"; then
      log_pass "Section vorhanden: $SECTION"
    else
      log_fail "Section fehlt: $SECTION"
      FAILED_PLANS=$((FAILED_PLANS + 1))
    fi
  done

  # TDD-Steps vorhanden?
  if grep -q "Step.*RED\|Step.*GREEN\|Step.*REFACTOR\|Step.*COMMIT" "$PLAN_FILE"; then
    log_pass "TDD-Steps vorhanden"
  else
    log_warn "TDD-Steps unvollständig (RED/GREEN/REFACTOR/COMMIT)"
  fi

  # Files-Definition pro Task?
  if grep -q "Files:" "$PLAN_FILE" && grep -qE "Create:|Modify:|Test:" "$PLAN_FILE"; then
    log_pass "Files-Definition (Create/Modify/Test) vorhanden"
  else
    log_warn "Files-Definition unvollständig"
  fi

  PASSED_PLANS=$((PASSED_PLANS + 1))
done

# ── Verdict ─────────────────────────────────────────────────────────
echo
echo "════════════════════════════════════════════════════════════"
echo "  Plan-Validator-Ergebnis"
echo "════════════════════════════════════════════════════════════"
echo "  Total:  $TOTAL_PLANS"
echo "  Passed: $PASSED_PLANS"
echo "  Failed: $FAILED_PLANS"
echo

if [[ $FAILED_PLANS -gt 0 ]]; then
  log_fail "$FAILED_PLANS Pläne mit Format-Fehlern"
  exit 1
else
  log_pass "Alle $TOTAL_PLANS Pläne entsprechen dem Format"
  exit 0
fi
