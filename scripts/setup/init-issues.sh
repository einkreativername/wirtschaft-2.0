#!/usr/bin/env bash
# init-issues.sh — Erstellt alle 115 Issues aus dem Backlog in den 3 Repos
#
# Stand: 2026-07-23 (Rev1) — 97 + 18 neue Issues aus dev.digital-dorf.de-Evaluation
#
# Voraussetzungen:
#   - gh CLI installiert + als 'einkreativername' authentifiziert
#   - Backlog-Datei vorhanden: docs/superpowers/issues/backlog.md
#
# Usage: bash scripts/setup/init-issues.sh
#
# Hinweis: Sub-Issue-IDs (#63a-#63d, #83a-#83i) werden unterstützt
#          (Rev1-Erweiterung für Material Symbols, Public-Pages etc.)

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_ok()   { echo -e "${GREEN}✅${NC} $1"; }
log_warn() { echo -e "${YELLOW}⚠️ ${NC} $1"; }
log_err()  { echo -e "${RED}❌${NC} $1"; }
log_info() { echo -e "ℹ️  $1"; }

# Argumente parsen
DRY_RUN=false
VERBOSE=false
while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run)
      DRY_RUN=true
      shift
      ;;
    --verbose|-v)
      VERBOSE=true
      shift
      ;;
    --help|-h)
      echo "Usage: bash init-issues.sh [--dry-run] [--verbose]"
      echo ""
      echo "Options:"
      echo "  --dry-run    Nur parsen, keine Issues erstellen"
      echo "  --verbose    Detail-Output pro Issue"
      echo "  --help       Diese Hilfe anzeigen"
      exit 0
      ;;
    *)
      log_err "Unbekanntes Argument: $1"
      exit 1
      ;;
  esac
done

BACKLOG_FILE="docs/superpowers/issues/backlog.md"

if [[ ! -f "$BACKLOG_FILE" ]]; then
  log_err "Backlog-Datei nicht gefunden: $BACKLOG_FILE"
  exit 1
fi

if [[ "$DRY_RUN" == false ]] && ! gh auth status &>/dev/null; then
  log_err "gh CLI nicht authentifiziert (oder --dry-run verwenden)"
  exit 1
fi

# Repository-Mapping
declare -A REPO_MAP=(
  ["wirtschaft-2.0"]="wirtschaft-2.0"
  ["wirtschaft-shared"]="wirtschaft-shared"
  ["wirtschaft-server"]="wirtschaft-server"
  ["wirtschaft-webapp"]="wirtschaft-webapp"
)

# Parse Backlog-Markdown und erstelle Issues
# Pattern: | #N | repo | title | labels |
ISSUE_COUNT=0
SKIPPED_COUNT=0
FAILED_COUNT=0

# Issues in Array parsen
ISSUES=()

# Lese-Logik: pro Wellen-Section, jede Tabellen-Zeile
# Format: | #N | REPO | TITLE | LABELS | DEPENDS-ON |
# Wir nehmen nur Zeilen mit `#\d+` am Anfang der ersten Zelle

while IFS= read -r LINE; do
  # Skip non-table lines
  # Match: | #N | or | #Na | (Sub-Issue-IDs aus Rev1)
  [[ ! "$LINE" =~ ^\|\ *#[0-9]+[a-z]?\ *\| ]] && continue

  # Parse Felder
  ISSUE_ID=$(echo "$LINE" | awk -F'|' '{print $2}' | tr -d ' #' | xargs)
  REPO=$(echo "$LINE" | awk -F'|' '{print $3}' | xargs)
  TITLE=$(echo "$LINE" | awk -F'|' '{print $4}' | xargs)
  LABELS=$(echo "$LINE" | awk -F'|' '{print $5}' | xargs)
  DEPENDS=$(echo "$LINE" | awk -F'|' '{print $6}' | xargs)

  if [[ -z "$ISSUE_ID" || -z "$REPO" || -z "$TITLE" ]]; then
    continue
  fi

  # Validiere Repo
  if [[ -z "${REPO_MAP[$REPO]:-}" ]]; then
    log_warn "Issue #$ISSUE_ID: unbekanntes Repo '$REPO', skip"
    SKIPPED_COUNT=$((SKIPPED_COUNT + 1))
    continue
  fi

  GH_REPO="einkreativername/$REPO"

  # Body mit Spec-Reference
  WELLE=$(echo "$LABELS" | grep -oE "welle-[0-9]" | head -1)
  WELLE_NUM="${WELLE#welle-}"

  # Plan-Reference ableiten (Sub-Issues haben oft spezifischen Plan)
  if [[ -z "$WELLE_NUM" ]]; then
    PLAN_REF="(kein Welle-Label gefunden)"
  else
    PLAN_REF="\`docs/superpowers/plans/welle-$WELLE_NUM/welle-$WELLE_NUM-*.md\`"
  fi

  BODY="## Welle
$WELLE

## Plan
Siehe $PLAN_REF für detaillierte atomare Steps.

## Acceptance Criteria
- [ ] Spec erfüllt
- [ ] Tests grün (Coverage ≥ Ziel)
- [ ] Quality-Gates PASSED
- [ ] Conventional Commits eingehalten

## Dependencies
${DEPENDS:-Keine}

## Rev1-Info
Falls \`**NEU:\`** im Titel: Issue aus dev.digital-dorf.de-Evaluation (2026-07-23).

## Definition of Done
Siehe \`docs/superpowers/README.md\` Section 7.

🤖 Generated with superpower-10x from \`docs/superpowers/issues/backlog.md\`"

  if [[ "$DRY_RUN" == true ]]; then
    log_info "[DRY-RUN] Würde erstellen: #$ISSUE_ID in $REPO: $TITLE"
    log_info "[DRY-RUN]   Labels: $LABELS"
    log_info "[DRY-RUN]   Plan: $PLAN_REF"
    ISSUE_COUNT=$((ISSUE_COUNT + 1))
    continue
  fi

  # Prüfe ob Issue schon existiert (per Title)
  EXISTING=$(gh issue list --repo "$GH_REPO" --state all --search "$TITLE in:title" --json number --jq '.[0].number' 2>/dev/null || echo "")

  if [[ -n "$EXISTING" ]]; then
    log_warn "Issue #$ISSUE_ID existiert bereits in $REPO (#$EXISTING): $TITLE"
    SKIPPED_COUNT=$((SKIPPED_COUNT + 1))
    continue
  fi

  # Erstelle Issue
  LABEL_ARGS=""
  IFS=',' read -ra LABEL_ARRAY <<< "$LABELS"
  for LABEL in "${LABEL_ARRAY[@]}"; do
    LABEL=$(echo "$LABEL" | xargs) # trim
    [[ -n "$LABEL" ]] && LABEL_ARGS="$LABEL_ARGS --label $LABEL"
  done

  if [[ "$VERBOSE" == true ]]; then
    log_info "Erstelle Issue #$ISSUE_ID in $REPO..."
  fi

  if gh issue create \
    --repo "$GH_REPO" \
    --title "$TITLE" \
    --body "$BODY" \
    $LABEL_ARGS \
    2>/dev/null; then
    log_ok "Issue #$ISSUE_ID erstellt in $REPO: $TITLE"
    ISSUE_COUNT=$((ISSUE_COUNT + 1))
  else
    log_err "Issue #$ISSUE_ID FEHLGESCHLAGEN in $REPO: $TITLE"
    FAILED_COUNT=$((FAILED_COUNT + 1))
  fi

  # Rate-Limit: max 1 Issue/Sekunde
  sleep 1
done < "$BACKLOG_FILE"

# ── Zusammenfassung ───────────────────────────────────────────────
echo
echo "════════════════════════════════════════════════════════════"
if [[ "$DRY_RUN" == true ]]; then
  echo "  Issue-Bulk-Creation [DRY-RUN] abgeschlossen"
else
  echo "  Issue-Bulk-Creation abgeschlossen"
fi
echo "════════════════════════════════════════════════════════════"
echo "  Verarbeitet: $((ISSUE_COUNT + SKIPPED_COUNT + FAILED_COUNT))"
echo "  Erstellt: $ISSUE_COUNT"
echo "  Übersprungen: $SKIPPED_COUNT (existierten bereits)"
echo "  Fehler: $FAILED_COUNT"
echo

if [[ $FAILED_COUNT -gt 0 ]]; then
  log_err "$FAILED_COUNT Issues konnten nicht erstellt werden"
  exit 1
else
  if [[ "$DRY_RUN" == true ]]; then
    log_ok "DRY-RUN erfolgreich (keine Issues erstellt)"
  else
    log_ok "Alle Issues erfolgreich erstellt (oder übersprungen)"
  fi
  exit 0
fi
