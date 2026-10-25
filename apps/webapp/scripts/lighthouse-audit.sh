#!/bin/bash
# scripts/lighthouse-audit.sh — W13-5 — Performance-Audit
#
# Führt Lighthouse auf der Production-URL aus, parsed den Overall-Score.
# Exit-Code 0 wenn Score ≥ 90, sonst 1.
#
# Usage:
#   ./scripts/lighthouse-audit.sh                              # default: /
#   ./scripts/lighthouse-audit.sh https://wirtschaft-2-0.vercel.app/signin
#   ./scripts/lighthouse-audit.sh --json                       # full JSON output

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
WEBAPP_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

URL="${1:-https://wirtschaft-2-0.vercel.app/}"
CHROME_PATH="${CHROME_PATH:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"

# JSON-Output für Parsing
TMP_JSON=$(mktemp /tmp/lh.XXXXXX.json)
trap "rm -f $TMP_JSON" EXIT

echo "▶️  Running Lighthouse on $URL..."

# Führe Lighthouse aus (headless Chrome)
# throttlingMethod=provided misst ohne künstliche Verlangsamung (real-world-Score)
# throttlingMethod=simulate (default) simuliert 3G + 4x CPU-Throttling (mobile-realistic)
THROTTLE="${LH_THROTTLE:-simulate}"
cd "$WEBAPP_DIR"
./node_modules/.bin/lighthouse "$URL" \
  --only-categories=performance,accessibility,best-practices,seo \
  --output=json \
  --output-path="$TMP_JSON" \
  --chrome-path="$CHROME_PATH" \
  --chrome-flags="--headless --no-sandbox --disable-gpu --disable-dev-shm-usage" \
  --throttling-method="$THROTTLE" \
  --quiet \
  --max-wait-for-load=30000 \
  2>/dev/null || {
    echo "❌ Lighthouse failed to run. Check Chrome at: $CHROME_PATH"
    exit 1
  }

# Parse scores
SCORES=$(node -e "
const r = require('$TMP_JSON');
const cats = r.categories;
const get = (k) => Math.round((cats[k]?.score ?? 0) * 100);
console.log(JSON.stringify({
  performance: get('performance'),
  accessibility: get('accessibility'),
  bestPractices: get('best-practices'),
  seo: get('seo'),
  lcp: r.audits['largest-contentful-paint']?.numericValue?.toFixed(0),
  cls: r.audits['cumulative-layout-shift']?.numericValue?.toFixed(3),
  tbt: r.audits['total-blocking-time']?.numericValue?.toFixed(0),
  fcp: r.audits['first-contentful-paint']?.numericValue?.toFixed(0),
}));
" 2>/dev/null) || {
  echo "❌ Failed to parse Lighthouse JSON"
  exit 1
}

# Pretty-print
echo ""
echo "📊 Lighthouse Scores for $URL"
echo "═══════════════════════════════════════"
echo "  Performance:    $(echo $SCORES | node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8"));console.log(j.performance)')%"
echo "  Accessibility:  $(echo $SCORES | node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8"));console.log(j.accessibility)')%"
echo "  Best Practices: $(echo $SCORES | node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8"));console.log(j.bestPractices)')%"
echo "  SEO:            $(echo $SCORES | node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8"));console.log(j.seo)')%"
echo "═══════════════════════════════════════"
echo "  LCP:            $(echo $SCORES | node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8"));console.log(j.lcp,"ms")')"
echo "  FCP:            $(echo $SCORES | node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8"));console.log(j.fcp,"ms")')"
echo "  TBT:            $(echo $SCORES | node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8"));console.log(j.tbt,"ms")')"
echo "  CLS:            $(echo $SCORES | node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8"));console.log(j.cls)')"
echo "═══════════════════════════════════════"

# Check Performance ≥ 90
PERF=$(echo $SCORES | node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8"));console.log(j.performance)')
if [ "$PERF" -ge 90 ]; then
  echo "✅ Performance gate PASSED (≥90)"
  exit 0
else
  echo "⚠️  Performance gate FAILED (<90) — consider further optimization"
  exit 1
fi
