import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@localhost:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
const { __resetCacheForTesting } = await import('../../../lib/cache.js');
const { users, groups, userGroups, products } = await import('../../../db/schema.js');
const { discoverService } = await import('../discoverService.js');

async function cleanup() {
  await db.delete(products);
  await db.delete(userGroups);
  await db.execute(`DELETE FROM wirtschaft2.groups WHERE name LIKE 'Discover-Test%' OR name LIKE 'Route-Test-Product%' OR name LIKE 'Route-Test%' OR name = 'TEST-CATALOG-GROUP' OR name LIKE 'Holzmanufaktur%'`);
  await db.delete(users).where(eq(users.email, 'discover-test@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'product-route-test@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'product-route-test2@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'catalog-test@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'catalog-test2@wirtschaft.local'));
}

describe('discoverService.discover (Map-Discovery)', () => {
  beforeEach(async () => {
    await cleanup();
    await __resetCacheForTesting(); // Welle 9-01: Cache zwischen Tests leeren
  });

  afterAll(async () => {
    await cleanup();
  });

  it('returns groups + products within radius', async () => {
    // Setup: 1 user, 2 groups near Demmin (53.9, 13.05), 1 group far away
    const [user] = await db.insert(users).values({
      email: 'discover-test@wirtschaft.local',
    }).returning();

    const [nearGroup1] = await db.insert(groups).values({
      type: 'BUSINESS',
      name: 'Discover-Test Hof Sonnenschein',
      subcategory: 'LANDWIRTSCHAFT',
      latitude: 53.92,
      longitude: 13.08,
      isPublic: true,
      isActive: true,
      createdBy: user.id,
    }).returning();

    const [nearGroup2] = await db.insert(groups).values({
      type: 'BUSINESS',
      name: 'Discover-Test Tischlerei Müller',
      subcategory: 'HANDWERK',
      latitude: 53.88,
      longitude: 13.02,
      isPublic: true,
      isActive: true,
      createdBy: user.id,
    }).returning();

    const [farGroup] = await db.insert(groups).values({
      type: 'BUSINESS',
      name: 'Discover-Test Bäckerei München',
      subcategory: 'GASTRO',
      latitude: 48.13,
      longitude: 11.57,
      isPublic: true,
      isActive: true,
      createdBy: user.id,
    }).returning();

    await db.insert(userGroups).values([
      { userId: user.id, groupId: nearGroup1.id, roleInGroup: 'OWNER', isPrimary: true },
      { userId: user.id, groupId: nearGroup2.id, roleInGroup: 'OWNER', isPrimary: false },
      { userId: user.id, groupId: farGroup.id, roleInGroup: 'OWNER', isPrimary: false },
    ]);

    // Discover: center = Demmin (53.9, 13.05), radius = 30km
    const result = await discoverService.discover({
      lat: 53.9,
      lng: 13.05,
      radiusKm: 30,
      types: ['groups'],
    });

    expect(result.groups.length).toBeGreaterThanOrEqual(2);
    const nearGroupNames = result.groups.map((g) => g.name);
    expect(nearGroupNames).toContain('Discover-Test Hof Sonnenschein');
    expect(nearGroupNames).toContain('Discover-Test Tischlerei Müller');
    expect(result.groups.find((g) => g.name === 'Discover-Test Bäckerei München')).toBeUndefined();
  });

  it('excludes private groups', async () => {
    const [user] = await db.insert(users).values({
      email: 'discover-test@wirtschaft.local',
    }).returning();

    await db.insert(groups).values([
      {
        type: 'BUSINESS',
        name: 'Discover-Test Public Group',
        latitude: 53.92, longitude: 13.08,
        isPublic: true, isActive: true, createdBy: user.id,
      },
      {
        type: 'BUSINESS',
        name: 'Discover-Test Private Group',
        latitude: 53.92, longitude: 13.08,
        isPublic: false, isActive: true, createdBy: user.id,
      },
    ]);

    const result = await discoverService.discover({
      lat: 53.9, lng: 13.05, radiusKm: 30, types: ['groups'],
    });

    const publicGroup = result.groups.find((g) => g.name === 'Discover-Test Public Group');
    const privateGroup = result.groups.find((g) => g.name === 'Discover-Test Private Group');
    expect(publicGroup).toBeDefined();
    expect(privateGroup).toBeUndefined();
  });

  it('filters by type=products only (returns products in radius)', async () => {
    const [user] = await db.insert(users).values({
      email: 'discover-test@wirtschaft.local',
    }).returning();

    const [group] = await db.insert(groups).values({
      type: 'BUSINESS',
      name: 'Discover-Test Hof',
      subcategory: 'LANDWIRTSCHAFT',
      latitude: 53.92, longitude: 13.08,
      isPublic: true, isActive: true, createdBy: user.id,
    }).returning();

    await db.insert(userGroups).values({
      userId: user.id, groupId: group.id, roleInGroup: 'OWNER', isPrimary: true,
    });

    await db.insert(products).values([
      {
        groupId: group.id, name: 'Discover-Test Tomaten', slug: 'discover-test-tomaten',
        category: 'GEMUESE', unit: 'kg', priceCents: 599, stockQuantity: 50,
        isActive: true, createdBy: user.id,
      },
      {
        groupId: group.id, name: 'Discover-Test Eier', slug: 'discover-test-eier',
        category: 'EIER', unit: 'stueck', priceCents: 300, stockQuantity: 100,
        isActive: true, createdBy: user.id,
      },
    ]);

    const result = await discoverService.discover({
      lat: 53.9, lng: 13.05, radiusKm: 30, types: ['products'],
    });

    expect(result.groups.length).toBe(0);
    const productNames = result.products.map((p) => p.name);
    expect(productNames).toContain('Discover-Test Tomaten');
    expect(productNames).toContain('Discover-Test Eier');
  });

  it('returns both groups + products when types is omitted (default: all)', async () => {
    const [user] = await db.insert(users).values({
      email: 'discover-test@wirtschaft.local',
    }).returning();

    const [group] = await db.insert(groups).values({
      type: 'BUSINESS',
      name: 'Discover-Test Hof mit Produkten',
      latitude: 53.92, longitude: 13.08,
      isPublic: true, isActive: true, createdBy: user.id,
    }).returning();

    await db.insert(userGroups).values({
      userId: user.id, groupId: group.id, roleInGroup: 'OWNER', isPrimary: true,
    });

    await db.insert(products).values({
      groupId: group.id, name: 'Discover-Test Kartoffeln', slug: 'discover-test-kartoffeln',
      category: 'GEMUESE', unit: 'kg', priceCents: 299, stockQuantity: 100,
      isActive: true, createdBy: user.id,
    });

    const result = await discoverService.discover({
      lat: 53.9, lng: 13.05, radiusKm: 30,
    });

    const testGroup = result.groups.find((g) => g.name === 'Discover-Test Hof mit Produkten');
    const testProduct = result.products.find((p) => p.name === 'Discover-Test Kartoffeln');
    expect(testGroup).toBeDefined();
    expect(testProduct).toBeDefined();
  });

  it('includes distance in km for each result (relative to query center)', async () => {
    const [user] = await db.insert(users).values({
      email: 'discover-test@wirtschaft.local',
    }).returning();

    await db.insert(groups).values({
      type: 'BUSINESS',
      name: 'Discover-Test Hof Nah',
      latitude: 53.91, longitude: 13.06,
      isPublic: true, isActive: true, createdBy: user.id,
    });

    const result = await discoverService.discover({
      lat: 53.9, lng: 13.05, radiusKm: 30, types: ['groups'],
    });

    const testGroup = result.groups.find((g) => g.name === 'Discover-Test Hof Nah');
    expect(testGroup).toBeDefined();
    expect(testGroup!.distanceKm).toBeGreaterThan(0);
    expect(testGroup!.distanceKm).toBeLessThan(5);
  });
});
