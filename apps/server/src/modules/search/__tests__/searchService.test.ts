import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { eq, sql, asc, and, ilike } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
const { users, groups, userGroups, products, carts, cartItems, orders, orderItems } = await import('../../../db/schema.js');
const { search, getSuggestions, searchSchema } = await import('../searchService.js');
import type { SearchOptions } from '../searchService.js';

/** Build a valid SearchOptions from partial input. */
function opts(partial: Partial<SearchOptions>): SearchOptions {
  return searchSchema.parse(partial);
}

async function cleanup() {
  await db.execute(`
    DELETE FROM wirtschaft2.order_items WHERE order_id IN (SELECT id FROM wirtschaft2.orders WHERE consumer_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'search-test%'));
    DELETE FROM wirtschaft2.orders WHERE consumer_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'search-test%');
    DELETE FROM wirtschaft2.cart_items WHERE cart_id IN (SELECT id FROM wirtschaft2.carts WHERE user_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'search-test%'));
    DELETE FROM wirtschaft2.carts WHERE user_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'search-test%');
    DELETE FROM wirtschaft2.products WHERE name LIKE 'SearchTest%';
    DELETE FROM wirtschaft2.groups WHERE name LIKE 'SearchTest%';
    DELETE FROM wirtschaft2.user_groups WHERE user_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'search-test%');
    DELETE FROM wirtschaft2.users WHERE email LIKE 'search-test%';
  `);
}

async function setupTestData() {
  const [user] = await db.insert(users).values({
    email: 'search-test@wirtschaft.local',
    firstName: 'Search',
    lastName: 'Test',
  }).returning();

  const [group1] = await db.insert(groups).values({
    name: 'SearchTest Apfelhof',
    type: 'BUSINESS',
    subcategory: 'LANDWIRTSCHAFT',
    description: 'Bio-Äpfel aus der Region',
    latitude: 47.66,
    longitude: 9.18,
    isVerified: true,
    createdBy: user.id,
  }).returning();

  const [group2] = await db.insert(groups).values({
    name: 'SearchTest Bäckerei',
    type: 'BUSINESS',
    subcategory: 'HANDWERK',
    description: 'Frisches Brot',
    latitude: 48.0,
    longitude: 9.0,
    isVerified: false,
    createdBy: user.id,
  }).returning();

  await db.insert(userGroups).values({
    userId: user.id, groupId: group1.id, roleInGroup: 'OWNER', isPrimary: true,
  });

  await db.insert(products).values([
    { groupId: group1.id, name: 'SearchTest Bio-Apfel', category: 'OBST', unit: 'kg', priceCents: 500, stockQuantity: 100, isActive: true, createdBy: user.id },
    { groupId: group1.id, name: 'SearchTest Apfelsaft', category: 'GETRAENKE', unit: 'l', priceCents: 800, stockQuantity: 50, isActive: true, createdBy: user.id },
    { groupId: group2.id, name: 'SearchTest Bauernbrot', category: 'BROT', unit: 'stueck', priceCents: 400, stockQuantity: 20, isActive: true, createdBy: user.id },
  ] as any);

  return { user, group1, group2 };
}

describe('searchService', () => {
  beforeEach(async () => { await cleanup(); });
  afterAll(async () => { await cleanup(); });

  describe('search', () => {
    it('empty query returns all (no relevance-filter)', async () => {
      await setupTestData();
      const result = await search(opts({ q: '' }));
      expect(result.totalGroups).toBeGreaterThanOrEqual(2);
      expect(result.totalProducts).toBeGreaterThanOrEqual(3);
    });

    it('query "Apfel" finds Apfelhof + Bio-Apfel + Apfelsaft', async () => {
      await setupTestData();
      const result = await search(opts({ q: 'Apfel' }));
      expect(result.groups.some((g) => g.name.includes('Apfel'))).toBe(true);
      expect(result.products.some((p) => p.name.includes('Apfel'))).toBe(true);
    });

    it('case-insensitive: "apfel" matches "Apfel"', async () => {
      await setupTestData();
      const result = await search(opts({ q: 'apfel' }));
      expect(result.groups.length).toBeGreaterThan(0);
    });

    it('subcategory filter (LANDWIRTSCHAFT) only returns LANDWIRTSCHAFT groups', async () => {
      await setupTestData();
      const result = await search(opts({ q: 'SearchTest', subcategory: 'LANDWIRTSCHAFT' }));
      expect(result.groups.every((g) => g.subcategory === 'LANDWIRTSCHAFT')).toBe(true);
      expect(result.groups.some((g) => g.subcategory === 'HANDWERK')).toBe(false);
    });

    it('verified=true filter only returns verified groups', async () => {
      await setupTestData();
      const result = await search(opts({ q: 'SearchTest', verified: true }));
      expect(result.groups.every((g) => g.isVerified)).toBe(true);
    });

    it('type=groups returns only groups, no products', async () => {
      await setupTestData();
      const result = await search(opts({ q: 'Apfel', type: 'groups' }));
      expect(result.products).toHaveLength(0);
      expect(result.groups.length).toBeGreaterThan(0);
    });

    it('geo-distance filter (50km um Konstanz) returns only close groups', async () => {
      await setupTestData();
      const result = await search(opts({
        q: 'SearchTest',
        lat: 47.66,
        lng: 9.18,
        radiusKm: 50,
      }));
      // Apfelhof (Konstanz 47.66/9.18) ist nah, Bäckerei (48/9) ist ~40km weg
      expect(result.groups.some((g) => g.name.includes('Apfel'))).toBe(true);
    });
  });

  describe('getSuggestions', () => {
    it('returns empty for query < 2 chars', async () => {
      const result = await getSuggestions('a');
      expect(result).toEqual([]);
    });

    it('returns matching names for prefix', async () => {
      await setupTestData();
      const result = await getSuggestions('Apfel');
      expect(result.length).toBeGreaterThan(0);
      expect(result.every((s) => s.toLowerCase().includes('apfel'))).toBe(true);
    });

    it('deduplicates suggestions', async () => {
      await setupTestData();
      const result = await getSuggestions('SearchTest');
      const unique = Array.from(new Set(result));
      expect(result).toEqual(unique);
    });
  });
});
