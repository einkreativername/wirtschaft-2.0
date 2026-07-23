import { describe, it, expect } from 'vitest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../db/client.js');
const { users } = await import('../../db/schema.js');
const { whereActive } = await import('../../db/softDelete.js');

describe('softDelete.whereActive', () => {
  // HINWEIS: pool.end() wird NICHT hier aufgerufen — siehe client.test.ts

  it('returns an SQL condition (isNull)', () => {
    const condition = whereActive(users.deletedAt);
    expect(condition).toBeDefined();
  });

  it('filters out soft-deleted users (live db)', async () => {
    // Setup: insert test user
    const testEmail = `test-${Date.now()}@example.com`;
    const [user] = await db.insert(users).values({
      email: testEmail,
      firstName: 'Test',
      lastName: 'User',
    }).returning();

    expect(user.id).toBeDefined();
    expect(user.deletedAt).toBeNull();

    // Soft-delete
    await db.update(users).set({ deletedAt: new Date() }).where(eq(users.id, user.id));

    // Query with whereActive should NOT return this user
    const active = await db.select().from(users).where(whereActive(users.deletedAt));
    const found = active.find((u) => u.id === user.id);
    expect(found).toBeUndefined();

    // Without whereActive, it should be returned
    const all = await db.select().from(users).where(eq(users.email, testEmail));
    expect(all.length).toBe(1);
    expect(all[0].deletedAt).not.toBeNull();

    // Cleanup
    await db.delete(users).where(eq(users.id, user.id));
  });
});
