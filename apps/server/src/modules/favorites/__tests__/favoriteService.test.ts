import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { sql } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@localhost:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
const { users, groups, products, favorites } = await import('../../../db/schema.js');
const { favoriteService } = await import('../favoriteService.js');

async function cleanup() {
  await db.execute(sql`
    DELETE FROM wirtschaft2.favorites WHERE user_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'fav-test%');
    DELETE FROM wirtschaft2.products WHERE name LIKE 'FavTest%';
    DELETE FROM wirtschaft2.user_groups WHERE user_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'fav-test%');
    DELETE FROM wirtschaft2.groups WHERE name LIKE 'FavTest%';
    DELETE FROM wirtschaft2.users WHERE email LIKE 'fav-test%';
  `);
}

async function setup() {
  const [user] = await db.insert(users).values({
    email: 'fav-test@wirtschaft.local',
    firstName: 'Fav', lastName: 'Test',
  }).returning();
  const [producer] = await db.insert(users).values({
    email: 'fav-test-producer@wirtschaft.local',
  }).returning();
  const [group] = await db.insert(groups).values({
    name: 'FavTest Hof', type: 'BUSINESS', subcategory: 'LANDWIRTSCHAFT',
    createdBy: producer.id,
  } as any).returning();
  const [product] = await db.insert(products).values({
    groupId: group.id, name: 'FavTest Apfel', category: 'OBST', unit: 'kg',
    priceCents: 500, stockQuantity: 100, isActive: true, createdBy: producer.id,
  } as any).returning();
  return { user, producer, group, product };
}

describe('favoriteService', () => {
  beforeEach(async () => { await cleanup(); });
  afterAll(async () => { await cleanup(); });

  describe('toggle', () => {
    it('adds favorite (toggle ON)', async () => {
      const { user, group } = await setup();
      const r = await favoriteService.toggle(user.id, { targetType: 'group', targetId: group.id });
      expect(r.isFavorited).toBe(true);
    });

    it('removes favorite (toggle OFF)', async () => {
      const { user, group } = await setup();
      await favoriteService.toggle(user.id, { targetType: 'group', targetId: group.id });
      const r = await favoriteService.toggle(user.id, { targetType: 'group', targetId: group.id });
      expect(r.isFavorited).toBe(false);
    });

    it('rejects non-existent group (BAD_REQUEST)', async () => {
      const { user } = await setup();
      await expect(favoriteService.toggle(user.id, { targetType: 'group', targetId: 999999 }))
        .rejects.toThrow(/not found/i);
    });

    it('rejects non-existent product', async () => {
      const { user } = await setup();
      await expect(favoriteService.toggle(user.id, { targetType: 'product', targetId: 999999 }))
        .rejects.toThrow(/not found/i);
    });
  });

  describe('isFavorited + getFavoritedIds', () => {
    it('returns true after toggle', async () => {
      const { user, group } = await setup();
      await favoriteService.toggle(user.id, { targetType: 'group', targetId: group.id });
      const isFav = await favoriteService.isFavorited(user.id, 'group', group.id);
      expect(isFav).toBe(true);
    });

    it('getFavoritedIds returns Set of ids', async () => {
      const { user, group, product } = await setup();
      await favoriteService.toggle(user.id, { targetType: 'group', targetId: group.id });
      await favoriteService.toggle(user.id, { targetType: 'product', targetId: product.id });
      const set = await favoriteService.getFavoritedIds(user.id, 'group', [group.id, 999]);
      expect(set.has(group.id)).toBe(true);
      expect(set.has(999)).toBe(false);
    });
  });

  describe('list', () => {
    it('lists mixed groups + products', async () => {
      const { user, group, product } = await setup();
      await favoriteService.toggle(user.id, { targetType: 'group', targetId: group.id });
      await favoriteService.toggle(user.id, { targetType: 'product', targetId: product.id });
      const list = await favoriteService.list(user.id);
      expect(list.totalGroups).toBe(1);
      expect(list.totalProducts).toBe(1);
    });

    it('filter by targetType', async () => {
      const { user, group, product } = await setup();
      await favoriteService.toggle(user.id, { targetType: 'group', targetId: group.id });
      await favoriteService.toggle(user.id, { targetType: 'product', targetId: product.id });
      const onlyGroups = await favoriteService.list(user.id, { targetType: 'group' });
      expect(onlyGroups.groups.length).toBe(1);
      expect(onlyGroups.products.length).toBe(0);
    });
  });
});
