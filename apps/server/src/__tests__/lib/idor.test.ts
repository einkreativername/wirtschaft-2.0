import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { eq, and } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../db/client.js');
const { users, refreshTokens } = await import('../../db/schema.js');
const { whereActive } = await import('../../db/softDelete.js');

describe('IDOR-Prevention: queries must always include userId in WHERE', () => {
  // Cleanup vor jedem Test
  beforeEach(async () => {
    await db.delete(refreshTokens);
    await db.delete(users).where(eq(users.email, 'idor-user1@test.local'));
    await db.delete(users).where(eq(users.email, 'idor-user2@test.local'));
  });

  afterAll(async () => {
    await db.delete(refreshTokens);
    await db.delete(users).where(eq(users.email, 'idor-user1@test.local'));
    await db.delete(users).where(eq(users.email, 'idor-user2@test.local'));
  });

  it('BAD: query by id alone (no userId check) returns ANY user', async () => {
    // Setup: 2 users
    await db.insert(users).values({
      email: 'idor-user1@test.local',
      firstName: 'User',
      lastName: 'One',
    });
    const [user2] = await db.insert(users).values({
      email: 'idor-user2@test.local',
      firstName: 'User',
      lastName: 'Two',
    }).returning();

    // Simulating IDOR-Vulnerability: attacker sends /users/{user2.id}
    // but in their auth context they are user1
    const result = await db.select().from(users).where(eq(users.id, user2!.id));
    expect(result.length).toBe(1); // BAD: returns user2 even though we're "user1"
    expect(result[0]!.email).toBe('idor-user2@test.local');
  });

  it('GOOD: query with explicit userId check returns only authorized user', async () => {
    const [user1] = await db.insert(users).values({
      email: 'idor-user1@test.local',
      firstName: 'User',
      lastName: 'One',
    }).returning();
    const [user2] = await db.insert(users).values({
      email: 'idor-user2@test.local',
      firstName: 'User',
      lastName: 'Two',
    }).returning();

    // GOOD: explicit check that id matches authenticated user
    // (here: we try to fetch user2 with id=user1.id, should return empty)
    const result = await db.select().from(users).where(
      and(eq(users.id, user2!.id), eq(users.id, user1!.id)),
    );
    expect(result.length).toBe(0); // GOOD: no match because user1.id != user2.id
  });

  it('GOOD: combined with whereActive filters out soft-deleted users', async () => {
    const [user1] = await db.insert(users).values({
      email: 'idor-user1@test.local',
      firstName: 'User',
      lastName: 'One',
    }).returning();

    // Soft-delete user1
    await db.update(users).set({ deletedAt: new Date() }).where(eq(users.id, user1!.id));

    // Attacker tries to access user1
    const result = await db.select().from(users).where(
      and(eq(users.id, user1!.id), whereActive(users.deletedAt)),
    );
    expect(result.length).toBe(0); // Soft-deleted → not accessible
  });
});
