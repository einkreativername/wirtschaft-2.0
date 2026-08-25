#!/bin/bash
# Re-deploy der Webapp mit neuer VITE_API_BASE nach Railway-Deploy
# Usage: ./scripts/redeploy-webapp.sh https://wirtschaft-2-0-api.up.railway.app

set -e

if [ -z "$1" ]; then
  echo "Usage: $0 <railway-api-url>"
  echo "Example: $0 https://wirtschaft-2-0-api.up.railway.app"
  exit 1
fi

API_URL="$1"
WEBAPP_DIR="$(cd "$(dirname "$0")/../apps/webapp" && pwd)"

echo "▶️  Setting VITE_API_BASE=$API_URL on Vercel (production)..."
cd "$WEBAPP_DIR"
vercel env rm VITE_API_BASE production --yes 2>&1 | tail -2
printf "%s" "$API_URL" | vercel env add VITE_API_BASE production --force 2>&1 | tail -2

echo "▶️  Rebuilding webapp..."
rm -rf .vercel/output
vercel build --prod --yes 2>&1 | tail -3

echo "▶️  Deploying to production..."
vercel deploy --prebuilt --prod --yes 2>&1 | tail -5

echo "✅ Done. Check https://wirtschaft-2-0.vercel.app"
