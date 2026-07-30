import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { and, eq, isNull, like, notLike } from 'drizzle-orm';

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
  reviewGroupVerification,
  listPendingVerifications,
} = await import('../adminService.js');
const { refreshTokens } = await import('../../../db/schema.js');
const { generateRefreshToken } = await import('../../../lib/auth.js');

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
  // Welle 10: Cleanup von anderen aktiven Admins, damit der last-admin-Test
  // zuverlässig funktioniert (nur unser Test-Admin soll übrig bleiben)
  await db
    .update(users)
    .set({ isActive: false, deletedAt: new Date() })
    .where(and(eq(users.role, 'ADMIN'), notLike(users.email, `${PREFIX}%`), isNull(users.deletedAt)));
}

describe('adminService', () => {
  let consumerId: number;
  let producerId: number;
  let adminId: number;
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
    const [a] = await db
      .insert(users)
      .values({
        email: `${PREFIX}admin@wirtschaft.local`,
        firstName: 'Carla',
        lastName: 'Admin',
        role: 'ADMIN',
        isActive: true,
        onboarded: true,
      })
      .returning();
    consumerId = c!.id;
    producerId = p!.id;
    adminId = a!.id;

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
    const updated = await updateUserAdmin(consumerId, { isActive: false, role: 'PRODUCER' }, adminId);
    expect(updated.isActive).toBe(false);
    expect(updated.role).toBe('PRODUCER');
  });

  it('listUsers search does not treat _ as a wildcard', async () => {
    const [literal] = await db
      .insert(users)
      .values({
        email: `${PREFIX}wildcard_test@wirtschaft.local`,
        firstName: 'Wild',
        role: 'CONSUMER',
        isActive: true,
        onboarded: true,
      })
      .returning();
    const [lookalike] = await db
      .insert(users)
      .values({
        email: `${PREFIX}wildcardxtest@wirtschaft.local`,
        firstName: 'Look',
        role: 'CONSUMER',
        isActive: true,
        onboarded: true,
      })
      .returning();

    const result = await listUsers({ q: 'wildcard_test' });
    expect(result.users.some((u) => u.id === literal!.id)).toBe(true);
    expect(result.users.some((u) => u.id === lookalike!.id)).toBe(false);
  });

  it('updateUserAdmin refuses to let an admin change their own role/active status', async () => {
    await expect(
      updateUserAdmin(adminId, { isActive: false }, adminId),
    ).rejects.toThrow(/own role or active status/i);
    await expect(
      updateUserAdmin(adminId, { role: 'CONSUMER' }, adminId),
    ).rejects.toThrow(/own role or active status/i);

    const stillAdmin = await getUserAdmin(adminId);
    expect(stillAdmin.role).toBe('ADMIN');
    expect(stillAdmin.isActive).toBe(true);
  });

  it('updateUserAdmin refuses to demote/deactivate the last active admin', async () => {
    // adminId is the only active ADMIN in this test's fixture data — a *different*
    // acting admin (consumerId, standing in for another admin account) still can't
    // remove the last one.
    await expect(
      updateUserAdmin(adminId, { isActive: false }, consumerId),
    ).rejects.toThrow(/last active admin/i);
  });

  it('updateUserAdmin serializes concurrent demotions instead of racing to zero active admins', async () => {
    // Exactly 2 active admins: adminId and second. Two requests concurrently
    // try to demote EACH OTHER — without the transaction + row lock, both could
    // read "the other admin is still active" before either write commits and
    // both succeed, leaving zero admins. With the fix, exactly one must win.
    const [second] = await db
      .insert(users)
      .values({
        email: `${PREFIX}admin-concurrent@wirtschaft.local`,
        firstName: 'Concurrent',
        role: 'ADMIN',
        isActive: true,
        onboarded: true,
      })
      .returning();

    const results = await Promise.allSettled([
      updateUserAdmin(adminId, { isActive: false }, second!.id),
      updateUserAdmin(second!.id, { isActive: false }, adminId),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);

    const remainingActive = await db
      .select({ id: users.id })
      .from(users)
      .where(and(isNull(users.deletedAt), eq(users.role, 'ADMIN'), eq(users.isActive, true)));
    expect(remainingActive.length).toBeGreaterThanOrEqual(1);
  });

  it('updateUserAdmin revokes outstanding refresh tokens when demoting/deactivating an admin', async () => {
    const [second] = await db
      .insert(users)
      .values({
        email: `${PREFIX}admin2@wirtschaft.local`,
        firstName: 'Second',
        role: 'ADMIN',
        isActive: true,
        onboarded: true,
      })
      .returning();
    const { hash } = generateRefreshToken();
    await db.insert(refreshTokens).values({
      userId: second!.id,
      tokenHash: hash,
      familyId: 'test-family',
      expiresAt: new Date(Date.now() + 60_000),
    });

    await updateUserAdmin(second!.id, { isActive: false }, adminId);

    const [token] = await db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.userId, second!.id));
    expect(token?.revokedAt).not.toBeNull();
  });

  it('softDeleteUserAdmin soft-deletes user', async () => {
    await softDeleteUserAdmin(consumerId, adminId);
    await expect(getUserAdmin(consumerId)).rejects.toThrow(/not found/i);
  });

  it('softDeleteUserAdmin refuses self-delete and last-admin delete', async () => {
    await expect(softDeleteUserAdmin(adminId, adminId)).rejects.toThrow(/own account/i);
    await expect(softDeleteUserAdmin(adminId, consumerId)).rejects.toThrow(/last active admin/i);
  });

  it('bulkSetActive updates multiple users', async () => {
    const n = await bulkSetActive([consumerId, producerId], false, adminId);
    expect(n).toBe(2);
    const list = await listUsers({ q: PREFIX, isActive: false });
    expect(list.users.length).toBeGreaterThanOrEqual(2);
  });

  it('bulkSetActive excludes the acting admin from the target list and blocks removing the last admin', async () => {
    // Bulk-deactivating [consumer, admin] as the admin themselves must silently
    // drop admin's own id and still succeed for the consumer.
    const n = await bulkSetActive([consumerId, adminId], false, adminId);
    expect(n).toBe(1);
    const admin = await getUserAdmin(adminId);
    expect(admin.isActive).toBe(true);

    // A different actor bulk-deactivating the last remaining admin is blocked outright.
    await expect(bulkSetActive([adminId], false, consumerId)).rejects.toThrow(/last active admin/i);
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

  it('listPendingVerifications hides a soft-deleted owner instead of leaking their PII', async () => {
    const before = await listPendingVerifications(50, 0);
    const item = before.items.find((i) => i.id === groupId);
    expect(item?.ownerEmail).toBe(`${PREFIX}producer@wirtschaft.local`);

    await softDeleteUserAdmin(producerId, adminId);

    const after = await listPendingVerifications(50, 0);
    const itemAfter = after.items.find((i) => i.id === groupId);
    expect(itemAfter).toBeDefined();
    expect(itemAfter?.ownerEmail).toBeNull();
    expect(itemAfter?.ownerName).toBeNull();
  });

  it('reviewGroupVerification approves/rejects and refuses a soft-deleted group', async () => {
    const approved = await reviewGroupVerification(groupId, adminId, 'approve', 'sieht gut aus');
    expect(approved.isVerified).toBe(true);
    expect(approved.isActive).toBe(true);
    expect(approved.verifiedBy).toBe(adminId);

    await db.update(groups).set({ deletedAt: new Date() }).where(eq(groups.id, groupId));
    await expect(
      reviewGroupVerification(groupId, adminId, 'reject'),
    ).rejects.toThrow(/not found/i);
  });
});
