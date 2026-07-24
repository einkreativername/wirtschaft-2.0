import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
const { users, groups, userGroups, pickupLocations, pickupSlots } = await import('../../../db/schema.js');
const { createPickupLocation, listPickupLocationsForGroup, createPickupSlot } = await import('../pickupService.js');

async function cleanup() {
  await db.delete(pickupSlots);
  await db.delete(pickupLocations);
  await db.delete(userGroups);
  await db.delete(groups).where(eq(groups.name, 'Pickup-Test-Hof'));
  await db.delete(users).where(eq(users.email, 'pickup-test@wirtschaft.local'));
}

async function setupTestData() {
  const [user] = await db.insert(users).values({
    email: 'pickup-test@wirtschaft.local',
    firstName: 'Pickup',
    lastName: 'Test',
  }).returning();

  const [group] = await db.insert(groups).values({
    name: 'Pickup-Test-Hof',
    type: 'BUSINESS',
    subcategory: 'LANDWIRTSCHAFT',
    createdBy: user.id,
  }).returning();

  await db.insert(userGroups).values({
    userId: user.id, groupId: group.id, roleInGroup: 'OWNER', isPrimary: true,
  });

  return { user, group };
}

describe('pickupService', () => {
  beforeEach(async () => { await cleanup(); });
  afterAll(async () => { await cleanup(); });

  it('creates pickup location', async () => {
    const { user, group } = await setupTestData();
    const loc = await createPickupLocation(user.id, group.id, {
      name: 'Marktstand',
      addressStreet: 'Musterstr 1',
      addressCity: 'Konstanz',
      addressZip: '78462',
      latitude: 47.66,
      longitude: 9.18,
    });
    expect(loc.id).toBeDefined();
    expect(loc.name).toBe('Marktstand');
  });

  it('non-staff cannot create pickup location', async () => {
    const { user, group } = await setupTestData();
    // demote user to MEMBER
    await db.update(userGroups)
      .set({ roleInGroup: 'MEMBER' })
      .where(eq(userGroups.userId, user.id));

    await expect(createPickupLocation(user.id, group.id, {
      name: 'X', addressStreet: 'Y', addressCity: 'Z', addressZip: '1',
      latitude: 47, longitude: 9,
    })).rejects.toThrow(/Staff role/);
  });

  it('lists only active locations by default', async () => {
    const { user, group } = await setupTestData();
    const loc1 = await createPickupLocation(user.id, group.id, {
      name: 'Active', addressStreet: 'A', addressCity: 'B', addressZip: '1', latitude: 47, longitude: 9,
    });
    const loc2 = await createPickupLocation(user.id, group.id, {
      name: 'Inactive', addressStreet: 'A', addressCity: 'B', addressZip: '1', latitude: 47, longitude: 9,
    });
    // Make loc2 inactive
    await db.update(pickupLocations).set({ isActive: false }).where(eq(pickupLocations.id, loc2.id));

    const activeList = await listPickupLocationsForGroup(group.id, true);
    expect(activeList.find((l) => l.id === loc1.id)).toBeDefined();
    expect(activeList.find((l) => l.id === loc2.id)).toBeUndefined();
  });

  it('creates pickup slot', async () => {
    const { user, group } = await setupTestData();
    const loc = await createPickupLocation(user.id, group.id, {
      name: 'X', addressStreet: 'A', addressCity: 'B', addressZip: '1', latitude: 47, longitude: 9,
    });
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const tomorrowEnd = new Date(tomorrow.getTime() + 60 * 60 * 1000);
    const slot = await createPickupSlot(user.id, loc.id, {
      startsAt: tomorrow.toISOString(),
      endsAt: tomorrowEnd.toISOString(),
      capacity: 10,
    });
    expect(slot.id).toBeDefined();
    expect(slot.capacity).toBe(10);
  });

  it('throws on invalid slot times (endsAt <= startsAt)', async () => {
    const { user, group } = await setupTestData();
    const loc = await createPickupLocation(user.id, group.id, {
      name: 'X', addressStreet: 'A', addressCity: 'B', addressZip: '1', latitude: 47, longitude: 9,
    });
    const now = new Date();
    const past = new Date(now.getTime() - 60 * 60 * 1000);
    await expect(createPickupSlot(user.id, loc.id, {
      startsAt: now.toISOString(),
      endsAt: past.toISOString(),
      capacity: 5,
    })).rejects.toThrow(/endsAt must be after/);
  });
});
