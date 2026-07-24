import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { eq, like } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL =
    'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
const { users, groups, orders } = await import('../../../db/schema.js');
const {
  getPlatformStats,
  listUsers,
  getUserAdmin,
  updateUserAdmin,
  softDeleteUserAdmin,
  bulkSetActive,
  getRecentActivity,
  listGroupsAdmin,
  setGroupVerified,
} = await import('../adminService.js');

const PREFIX = 'admin-svc-';

async function cleanup() {
  // Delete orders for test groups first
  const testGroups = await db
    .select({ id: groups.id })
    .from(groups)
    .where(like(groups.name, `${PREFIX}%`));
  for (const g of testGroups) {
    await db.delete(orders).where(eq(orders.groupId, g.id));
  }
  await db.delete(groups).where(like(groups.name, `${PREFIX}%`));
  await db.delete(users).where(like(users.email, `${PREFIX}%`));
}

describe('adminService', () => {
  let consumerId: number;
  let producerId: number;
  let groupId: number;

  beforeEach(async () => {
    await cleanup();
    const [c] = await db
      .insert(users)
      .values({
        email: `${PREFIX}consumer@wirtschaft.local`,
        firstName: 'Ada',
        lastName: 'Consumer',
        role: 'CONSUMER',
        isActive: true,
        onboarded: true,
      })
      .returning();
    const [p] = await db
      .insert(users)
      .values({
        email: `${PREFIX}producer@wirtschaft.local`,
        firstName: 'Bob',
        lastName: 'Producer',
        role: 'PRODUCER',
        isActive: true,
        onboarded: true,
      })
      .returning();
    consumerId = c!.id;
    producerId = p!.id;

    const [g] = await db
      .insert(groups)
      .values({
        name: `${PREFIX}Hof`,
        type: 'BUSINESS',
        subcategory: 'LANDWIRTSCHAFT',
        isVerified: false,
        isActive: true,
        createdBy: producerId,
      })
      .returning();
    groupId = g!.id;

    await db.insert(orders).values({
      consumerId,
      groupId,
      status: 'COMPLETED',
      subtotalCents: 1000,
      platformFeeCents: 50,
      totalCents: 1050,
      billingAddress: {
        name: 'Ada',
        street: 'Test 1',
        city: 'Berlin',
        zip: '10115',
        country: 'DE',
      },
    });
  });

  afterAll(async () => {
    await cleanup();
  });

  it('getPlatformStats includes users, producers, groups, orders, pending', async () => {
    const stats = await getPlatformStats();
    expect(stats.totalUsers).toBeGreaterThanOrEqual(2);
    expect(stats.totalProducers).toBeGreaterThanOrEqual(1);
    expect(stats.totalGroups).toBeGreaterThanOrEqual(1);
    expect(stats.orders30d).toBeGreaterThanOrEqual(1);
    expect(stats.revenue30dCents).toBeGreaterThanOrEqual(1050);
    expect(stats.pendingVerifications).toBeGreaterThanOrEqual(1);
    expect(stats.activeUsers).toBeGreaterThanOrEqual(2);
  });

  it('listUsers filters by role and search', async () => {
    const producers = await listUsers({ role: 'PRODUCER', q: PREFIX });
    expect(producers.users.every((u) => u.role === 'PRODUCER')).toBe(true);
    expect(producers.users.some((u) => u.id === producerId)).toBe(true);

    const search = await listUsers({ q: 'Ada' });
    expect(search.users.some((u) => u.id === consumerId)).toBe(true);
  });

  it('updateUserAdmin can deactivate and change role', async () => {
    const updated = await updateUserAdmin(consumerId, { isActive: false, role: 'PRODUCER' });
    expect(updated.isActive).toBe(false);
    expect(updated.role).toBe('PRODUCER');
  });

  it('softDeleteUserAdmin soft-deletes user', async () => {
    await softDeleteUserAdmin(consumerId);
    await expect(getUserAdmin(consumerId)).rejects.toThrow(/not found/i);
  });

  it('bulkSetActive updates multiple users', async () => {
    const n = await bulkSetActive([consumerId, producerId], false);
    expect(n).toBe(2);
    const list = await listUsers({ q: PREFIX, isActive: false });
    expect(list.users.length).toBeGreaterThanOrEqual(2);
  });

  it('getRecentActivity returns mixed feed', async () => {
    const activity = await getRecentActivity(20);
    expect(activity.length).toBeGreaterThan(0);
    expect(activity[0]).toHaveProperty('type');
    expect(activity[0]).toHaveProperty('label');
    expect(activity[0]).toHaveProperty('createdAt');
  });

  it('listGroupsAdmin + setGroupVerified', async () => {
    const pending = await listGroupsAdmin({ verified: false, limit: 50 });
    expect(pending.groups.some((g) => g.id === groupId)).toBe(true);

    const verified = await setGroupVerified(groupId, true);
    expect(verified.isVerified).toBe(true);

    const done = await listGroupsAdmin({ verified: true, limit: 50 });
    expect(done.groups.some((g) => g.id === groupId)).toBe(true);
  });
});
