#!/usr/bin/env tsx
/**
 * Seed-Script: Demo-Nutzer im Landkreis Konstanz.
 *
 * Setup:  cd apps/server && npx tsx scripts/seed-konstanz.ts
 * Reset:  cd apps/server && npx tsx scripts/seed-konstanz.ts --reset
 *
 * Der Lauf ist idempotent. Ein zweiter Start ohne --reset legt keine Duplikate an.
 */
import { readPool, writePool } from '../src/db/client.js';
import { resetKonstanzSeedBroad, seedKonstanz } from '../src/db/seedKonstanz.js';

async function main() {
  if (process.argv.includes('--reset')) {
    console.log('⚠️  RESET mode — deleting existing dummy data...');
    await resetKonstanzSeedBroad();
    console.log('✅ Reset complete.\n');
  }

  const counts = await seedKonstanz();
  console.log(`\nGruppen: ${counts.groups}, Produkte: ${counts.products}, Mitgliedschaften: ${counts.memberships}`);
  console.log('Test-Logins (alle Password: Test1234!)');
}

main()
  .then(async () => {
    await writePool.end();
    await readPool.end();
  })
  .catch(async (err: unknown) => {
    console.error('Seed failed:', err);
    await writePool.end().catch(() => undefined);
    await readPool.end().catch(() => undefined);
    process.exit(1);
  });
