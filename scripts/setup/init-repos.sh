#!/usr/bin/env bash
# init-repos.sh — Erstellt die 3 WIRtschaft-2.0-Repos auf GitHub
#
# Voraussetzungen:
#   - gh CLI installiert und als 'einkreativername' authentifiziert
#   - Git-User konfiguriert: einkreativername / sebi.bm57@gmail.com
#
# Usage: bash scripts/setup/init-repos.sh

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_ok()   { echo -e "${GREEN}✅${NC} $1"; }
log_warn() { echo -e "${YELLOW}⚠️ ${NC} $1"; }
log_err()  { echo -e "${RED}❌${NC} $1"; }

# ── Pre-flight Checks ───────────────────────────────────────────────
echo "════════════════════════════════════════════════════════════"
echo "  WIRtschaft 2.0 — Repo-Setup"
echo "════════════════════════════════════════════════════════════"
echo

# gh auth
if ! gh auth status &>/dev/null; then
  log_err "gh CLI nicht authentifiziert. Führe aus: gh auth login --user einkreativername"
  exit 1
fi

CURRENT_USER=$(gh api user --jq '.login' 2>/dev/null || echo "")
if [[ "$CURRENT_USER" != "einkreativername" ]]; then
  log_warn "gh ist als '$CURRENT_USER' angemeldet, nicht 'einkreativername'"
  log_warn "Switch: gh auth switch --user einkreativername"
  read -p "Trotzdem fortfahren? [y/N] " CONTINUE
  if [[ "$CONTINUE" != "y" ]]; then exit 1; fi
fi

# Git-User
GIT_USER=$(git config --global user.name || echo "")
GIT_EMAIL=$(git config --global user.email || echo "")
if [[ "$GIT_USER" != "einkreativername" || "$GIT_EMAIL" != "sebi.bm57@gmail.com" ]]; then
  log_warn "Git-User ist '$GIT_USER <$GIT_EMAIL>', nicht 'einkreativername <sebi.bm57@gmail.com>'"
  log_warn "Set mit: git config --global user.name einkreativername && git config --global user.email sebi.bm57@gmail.com"
  read -p "Jetzt setzen? [y/N] " SET_USER
  if [[ "$SET_USER" == "y" ]]; then
    git config --global user.name "einkreativername"
    git config --global user.email "sebi.bm57@gmail.com"
    log_ok "Git-User gesetzt"
  else
    log_err "Git-User nicht korrekt — Vercel-Deploys blockieren"
    exit 1
  fi
fi

# ── Repo-Erstellung ────────────────────────────────────────────────
REPOS=(
  "wirtschaft-2.0:Docs/Architektur/Spec-Pack (Root-Repo, kein Build)"
  "wirtschaft-shared:Zod-Contracts, Types, Constants (npm-Package)"
  "wirtschaft-server:Express + Drizzle + BullMQ + Redis + Socket.io (Backend)"
  "wirtschaft-webapp:Vite + React 19 + TanStack-Query + PWA (Frontend)"
)

PARENT_DIR="/Users/sk/Projects"
mkdir -p "$PARENT_DIR"

for REPO_ENTRY in "${REPOS[@]}"; do
  REPO="${REPO_ENTRY%%:*}"
  DESC="${REPO_ENTRY#*:}"

  echo
  echo "── $REPO ──"

  if gh repo view "einkreativername/$REPO" &>/dev/null; then
    log_warn "Repo existiert bereits, skip"
  else
    gh repo create "einkreativername/$REPO" \
      --private \
      --description "$DESC" \
      --add-readme=false \
      --gitignore=false \
      --license=none
    log_ok "Repo erstellt: https://github.com/einkreativername/$REPO"
  fi

  # Clone wenn nicht vorhanden
  if [[ ! -d "$PARENT_DIR/$REPO" ]]; then
    cd "$PARENT_DIR"
    git clone "https://github.com/einkreativername/$REPO.git"
    log_ok "Geclont nach $PARENT_DIR/$REPO"
  else
    log_warn "Lokal bereits vorhanden: $PARENT_DIR/$REPO"
  fi
done

# ── Branch-Protection ───────────────────────────────────────────────
echo
echo "── Branch-Protection ──"

for REPO_ENTRY in "${REPOS[@]}"; do
  REPO="${REPO_ENTRY%%:*}"

  gh api \
    --method PUT \
    -H "Accept: application/vnd.github+json" \
    "/repos/einkreativername/$REPO/branches/main/protection" \
    -f "required_status_checks[strict]=true" \
    -f "required_status_checks[contexts][]=lint" \
    -f "required_status_checks[contexts][]=typecheck" \
    -f "required_status_checks[contexts][]=test" \
    -f "enforce_admins=true" \
    -f "required_pull_request_reviews[dismiss_stale_reviews]=true" \
    -f "required_pull_request_reviews[required_approving_review_count]=1" \
    -f "restrictions=null" \
    2>/dev/null && log_ok "$REPO: Branch-Protection aktiv" || log_warn "$REPO: Branch-Protection konnte nicht gesetzt werden (ggf. manuelle Aktivierung nötig)"
done

# ── Labels ──────────────────────────────────────────────────────────
echo
echo "── Labels ──"

LABELS=(
  "welle-0:Setup-Phase (Repos, CI, docker-compose):#fef2c0"
  "welle-1:Foundation (Auth, DB, Workers):#fbca04"
  "welle-2:Domain-Module:#d93f0b"
  "welle-3:Realtime + Worker:#cccccc"
  "welle-4:Webapp-Shell:#cccccc"
  "welle-5:Webapp-Pages:#cccccc"
  "welle-6:Admin + Marketing:#cccccc"
  "welle-7:Data-Migration:#cccccc"
  "welle-8:Cutover:#cccccc"
  "bug:Etwas stimmt nicht:#d73a4a"
  "enhancement:Neue Feature-Anfrage:#a2eeef"
  "docs:Nur Dokumentation:#0075ca"
  "good first issue:Gut für Einsteiger:#7057ff"
  "priority:high:Hochpriorisiert:#b60205"
  "priority:medium:Mittelpriorisiert:#fbca04"
  "priority:low:Niedrigpriorisiert:#0e8a16"
)

for LABEL_ENTRY in "${LABELS[@]}"; do
  LABEL_NAME="${LABEL_ENTRY%%:*}"
  LABEL_DATA="${LABEL_ENTRY#*:}"
  LABEL_DESC="${LABEL_DATA%%:*}"
  LABEL_COLOR="${LABEL_DATA##*:}"

  for REPO_ENTRY in "${REPOS[@]}"; do
    REPO="${REPO_ENTRY%%:*}"
    gh label create "$LABEL_NAME" \
      --repo "einkreativername/$REPO" \
      --color "$LABEL_COLOR" \
      --description "$LABEL_DESC" \
      2>/dev/null || true
  done
done

log_ok "Labels erstellt"

# ── Zusammenfassung ────────────────────────────────────────────────
echo
echo "════════════════════════════════════════════════════════════"
echo "  Setup abgeschlossen!"
echo "════════════════════════════════════════════════════════════"
echo
echo "Repos:"
for REPO_ENTRY in "${REPOS[@]}"; do
  REPO="${REPO_ENTRY%%:*}"
  echo "  https://github.com/einkreativername/$REPO"
done
echo
echo "Nächste Schritte:"
echo "  1. bash scripts/setup/init-supabase-schemas.sh"
echo "  2. bash scripts/setup/init-railway.sh"
echo "  3. bash scripts/setup/init-vercel.sh"
echo "  4. Welle 0 Plan 01 abarbeiten: docs/superpowers/plans/welle-0-01-repo-layout.md"
echo
