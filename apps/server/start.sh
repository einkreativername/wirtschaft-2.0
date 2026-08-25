#!/bin/sh
# WIRtschaft 2.0 — Railway-Start-Script
# 1. Runs DB-Migrations (idempotent, tracked in __migrations table)
# 2. Optionally seeds test data (if SEED_DEMO_DATA=1)
# 3. Starts the Node server
#
# DATABASE_URL must be set (Railway injects it from the Postgres service).
# Other env vars are loaded by the app from process.env directly.

set -e

echo "▶️  WIRtschaft server starting..."
echo "    NODE_ENV=${NODE_ENV:-development}"
echo "    PORT=${PORT:-3001}"

# Step 1: Migrations
echo "▶️  Running DB migrations..."
node --import tsx/esm src/db/migrate.ts

# Step 2: Optional seed (demo data for the colleague-showcase)
if [ "${SEED_DEMO_DATA:-0}" = "1" ]; then
  echo "▶️  Seeding demo data (test users + Konstanz sample data)..."
  node --import tsx/esm scripts/seed-test-roles.ts || echo "⚠️  seed-test-roles failed (continuing)"
  node --import tsx/esm scripts/seed-konstanz.ts || echo "⚠️  seed-konstanz failed (continuing)"
fi

# Step 3: Start server
echo "✅ Starting node server..."
exec node dist/index.js
