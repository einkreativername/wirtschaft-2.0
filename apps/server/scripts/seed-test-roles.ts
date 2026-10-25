#!/usr/bin/env tsx
/**
 * Seed-Script: 4 Test-User — einer pro Rolle (CONSUMER, STAFF, ADMIN, MUNICIPAL)
 *
 * Passwort für alle: Test1234!  (gleich wie seed-konstanz.ts)
 *
 * Setup:  cd apps/server && npx tsx scripts/seed-test-roles.ts
 * Reset:  cd apps/server && npx tsx scripts/seed-test-roles.ts --reset
 */
import { db, readPool, writePool } from '../src/db/client.js';
import { users } from '../src/db/schema.js';
import { hash } from 'bcryptjs';
import { sql } from 'drizzle-orm';

const PREFIX = 'audit-';
const PASSWORD = 'Test1234!';

const TEST_USERS = [
  {
    email: `${PREFIX}consumer@wirtschaft.local`,
    role: 'CONSUMER' as const,
    roles: ['CONSUMER'] as const,
    firstName: 'Audit',
    lastName: 'Consumer',
  },
  {
    email: `${PREFIX}producer@wirtschaft.local`,
    role: 'PRODUCER' as const,
    roles: ['PRODUCER', 'CONSUMER'] as const,
    firstName: 'Audit',
    lastName: 'Producer',
  },
  {
    email: `${PREFIX}admin@wirtschaft.local`,
    role: 'ADMIN' as const,
    roles: ['ADMIN', 'CONSUMER'] as const,
    firstName: 'Audit',
    lastName: 'Admin',
  },
  {
    email: `${PREFIX}muni@wirtschaft.local`,
    role: 'MUNICIPAL' as const,
    roles: ['MUNICIPAL', 'CONSUMER'] as const,
    firstName: 'Audit',
    lastName: 'Municipal',
  },
];

async function main() {
  const isReset = process.argv.includes('--reset');

  if (isReset) {
    console.log('⚠️  RESET mode — deleting audit-* users...');
    await db.execute(sql`DELETE FROM wirtschaft2.users WHERE email LIKE ${PREFIX + '%'}`);
    console.log('✅ Reset complete.\n');
  }

  console.log('👤 Seeding 4 test users (CONSUMER, STAFF, ADMIN, MUNICIPAL)...\n');
  for (const u of TEST_USERS) {
    const pwHash = await hash(PASSWORD, 10);
    await db
      .insert(users)
      .values({
        email: u.email,
        passwordHash: pwHash,
        firstName: u.firstName,
        lastName: u.lastName,
        role: u.role,
        roles: [...u.roles],
        onboarded: true,
        emailVerified: true,
        isActive: true,
      })
      .onConflictDoUpdate({
        target: users.email,
        set: {
          passwordHash: pwHash,
          role: u.role,
          roles: [...u.roles],
          isActive: true, // Welle 12 #W12-12 Fix: re-aktivieren falls vorher deaktiviert
          onboarded: true,
          deletedAt: null, // Welle 12 #W12-13 Fix: clear soft-delete (Tests löschen User via Drizzle .delete() — das setzt deleted_at)
        },
      });
    console.log(`  ✓ ${u.role.padEnd(9)} ${u.email}`);
  }
  console.log(`\n✅ Done. Passwort für alle: ${PASSWORD}`);
}

main()
  .then(async () => {
    await writePool.end();
    await readPool.end();
  })
  .catch(async (err) => {
    console.error('Seed failed:', err);
    await writePool.end().catch(() => undefined);
    await readPool.end().catch(() => undefined);
    process.exit(1);
  });
