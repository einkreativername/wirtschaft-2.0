#!/bin/sh
# WIRtschaft 2.0 — Railway-Start-Script
# 1. Runs DB-Migrations (idempotent, tracked in __migrations table)
# 2. Optionally seeds test data (if SEED_DEMO_DATA is 1 or true)
# 3. Starts the Node server
#
# DATABASE_URL must be set (Railway injects it from the Postgres service).
# Other env vars are loaded by the app from process.env directly.

set -e

echo "▶️  WIRtschaft server starting..."
echo "    NODE_ENV=${NODE_ENV:-development}"
echo "    PORT=${PORT:-3001}"

# Step 1: Migrations (kompiliertes JS, kein tsx)
echo "▶️  Running DB migrations..."
node dist/db/migrate.js

# Step 2: Optional seed (demo data for the colleague-showcase)
# Akzeptiert 1 und true (Gross/Klein), analog zu DEMO_MODE.
seed_flag=$(printf '%s' "${SEED_DEMO_DATA:-}" | tr '[:upper:]' '[:lower:]' | tr -d '[:space:]')
if [ "$seed_flag" = "1" ] || [ "$seed_flag" = "true" ]; then
  echo "▶️  Seeding demo data (test users + Konstanz sample data)..."
  tsx scripts/seed-test-roles.ts || echo "⚠️  seed-test-roles failed (continuing)"
  tsx scripts/seed-konstanz.ts || echo "⚠️  seed-konstanz failed (continuing)"
fi

# Step 3: Start server
echo "✅ Starting node server..."
exec node dist/index.js
