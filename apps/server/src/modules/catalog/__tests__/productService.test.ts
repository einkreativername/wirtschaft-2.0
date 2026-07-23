import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
const { users, groups, userGroups, products, offers } = await import('../../../db/schema.js');
const { productService } = await import('../productService.js');

async function cleanupTest() {
  await db.delete(offers);
  await db.delete(products).where(eq(products.name, 'TEST-PRODUCT'));
  await db.delete(userGroups);
  await db.delete(groups).where(eq(groups.name, 'TEST-CATALOG-GROUP'));
  await db.delete(users).where(eq(users.email, 'catalog-test@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'catalog-test2@wirtschaft.local'));
}

describe('productService.createProduct', () => {
  beforeEach(async () => {
    await cleanupTest();
  });

  afterAll(async () => {
    await cleanupTest();
  });

  it('creates a product for a BUSINESS group (Landwirtschaft)', async () => {
    // Setup: User + Group
    const [user] = await db.insert(users).values({
      email: 'catalog-test@wirtschaft.local',
    }).returning();
    const [group] = await db.insert(groups).values({
      type: 'BUSINESS',
      name: 'TEST-CATALOG-GROUP',
      subcategory: 'LANDWIRTSCHAFT',
      createdBy: user.id,
    }).returning();
    await db.insert(userGroups).values({
      userId: user.id, groupId: group.id, roleInGroup: 'OWNER', isPrimary: true,
    });

    const product = await productService.createProduct({
      groupId: group.id,
      createdByUserId: user.id,
      name: 'TEST-PRODUCT Bio-Tomaten',
      description: 'Frische Bio-Tomaten aus Demmin',
      category: 'GEMUESE',
      unit: 'kg',
      priceCents: 599, // 5,99 €
      stockQuantity: 50,
    });

    expect(product.name).toBe('TEST-PRODUCT Bio-Tomaten');
    expect(product.priceCents).toBe(599);
    expect(product.groupId).toBe(group.id);
    expect(product.unit).toBe('kg');
  });

  it('rejects creation if user is not a member of the group', async () => {
    const [user1] = await db.insert(users).values({ email: 'catalog-test@wirtschaft.local' }).returning();
    const [user2] = await db.insert(users).values({ email: 'catalog-test2@wirtschaft.local' }).returning();
    const [group] = await db.insert(groups).values({
      type: 'BUSINESS', name: 'TEST-CATALOG-GROUP', createdBy: user1.id,
    }).returning();
    await db.insert(userGroups).values({
      userId: user1.id, groupId: group.id, roleInGroup: 'OWNER', isPrimary: true,
    });

    // user2 ist NICHT Member
    await expect(
      productService.createProduct({
        groupId: group.id,
        createdByUserId: user2.id,
        name: 'TEST-PRODUCT Hack',
        unit: 'stueck',
        priceCents: 100,
        stockQuantity: 1,
        category: 'SONSTIGE',
      }),
    ).rejects.toThrow(/not a member/);
  });
});

describe('productService.listPublicProducts', () => {
  beforeEach(async () => {
    await cleanupTest();
  });

  afterAll(async () => {
    await cleanupTest();
  });

  it('returns active products from public groups', async () => {
    const [user] = await db.insert(users).values({ email: 'catalog-test@wirtschaft.local' }).returning();
    const [group] = await db.insert(groups).values({
      type: 'BUSINESS', name: 'TEST-CATALOG-GROUP', subcategory: 'HANDWERK',
      isPublic: true, isActive: true, createdBy: user.id,
    }).returning();
    await db.insert(userGroups).values({
      userId: user.id, groupId: group.id, roleInGroup: 'OWNER', isPrimary: true,
    });

    // 2 aktive Produkte
    await productService.createProduct({
      groupId: group.id, createdByUserId: user.id,
      name: 'TEST-PRODUCT Tisch', unit: 'stueck', priceCents: 39900, stockQuantity: 1, category: 'MOEBEL',
    });
    await productService.createProduct({
      groupId: group.id, createdByUserId: user.id,
      name: 'TEST-PRODUCT Stuhl', unit: 'stueck', priceCents: 19900, stockQuantity: 5, category: 'MOEBEL',
    });

    const products = await productService.listPublicProducts({ category: 'MOEBEL' });
    expect(products.length).toBe(2);
  });
});
