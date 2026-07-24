import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { eq, and, sql } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { users, groups, userGroups, products } = await import('../../db/schema.js');

const app = createApp();

async function cleanup() {
  await db.execute(`
    DELETE FROM wirtschaft2.products WHERE name LIKE 'SearchRouteTest%';
    DELETE FROM wirtschaft2.user_groups WHERE user_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'search-route-test%');
    DELETE FROM wirtschaft2.groups WHERE name LIKE 'SearchRouteTest%';
    DELETE FROM wirtschaft2.users WHERE email LIKE 'search-route-test%';
  `);
}

async function setupTestData() {
  const [user] = await db.insert(users).values({
    email: 'search-route-test@wirtschaft.local',
    firstName: 'Search',
    lastName: 'Route',
  }).returning();

  const [group1] = await db.insert(groups).values({
    name: 'SearchRouteTest Apfelhof',
    type: 'BUSINESS',
    subcategory: 'LANDWIRTSCHAFT',
    description: 'Bio-Äpfel aus der Region',
    latitude: 47.66,
    longitude: 9.18,
    isVerified: true,
    createdBy: user.id,
  }).returning();

  const [group2] = await db.insert(groups).values({
    name: 'SearchRouteTest Bäckerei',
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
    { groupId: group1.id, name: 'SearchRouteTest Bio-Apfel', category: 'OBST', unit: 'kg', priceCents: 500, stockQuantity: 100, isActive: true, createdBy: user.id },
    { groupId: group1.id, name: 'SearchRouteTest Apfelsaft', category: 'GETRAENKE', unit: 'l', priceCents: 800, stockQuantity: 50, isActive: true, createdBy: user.id },
    { groupId: group2.id, name: 'SearchRouteTest Bauernbrot', category: 'BROT', unit: 'stueck', priceCents: 400, stockQuantity: 20, isActive: true, createdBy: user.id },
  ] as any);

  return { user, group1, group2 };
}

describe('GET /search', () => {
  beforeEach(async () => { await cleanup(); });
  afterAll(async () => { await cleanup(); });

  it('returns groups + products for query "Apfel" (public, no auth)', async () => {
    await setupTestData();
    const res = await request(app).get('/search?q=Apfel');
    expect(res.status).toBe(200);
    expect(res.body.totalGroups).toBeGreaterThanOrEqual(1);
    expect(res.body.totalProducts).toBeGreaterThanOrEqual(2);
    expect(res.body.query).toBe('Apfel');
  });

  it('type=groups returns only groups, no products', async () => {
    await setupTestData();
    const res = await request(app).get('/search?q=SearchRouteTest&type=groups');
    expect(res.status).toBe(200);
    expect(res.body.products).toEqual([]);
    expect(res.body.groups.length).toBeGreaterThanOrEqual(2);
  });

  it('subcategory filter restricts to LANDWIRTSCHAFT', async () => {
    await setupTestData();
    const res = await request(app).get('/search?q=SearchRouteTest&subcategory=LANDWIRTSCHAFT');
    expect(res.status).toBe(200);
    res.body.groups.forEach((g: any) => {
      expect(g.subcategory).toBe('LANDWIRTSCHAFT');
    });
  });

  it('verified=true only returns verified groups', async () => {
    await setupTestData();
    const res = await request(app).get('/search?q=SearchRouteTest&verified=true');
    expect(res.status).toBe(200);
    res.body.groups.forEach((g: any) => {
      expect(g.isVerified).toBe(true);
    });
  });

  it('rejects invalid sortBy enum with 400', async () => {
    const res = await request(app).get('/search?sortBy=invalid');
    expect(res.status).toBe(400);
  });

  it('rejects radiusKm > 500 with 400', async () => {
    const res = await request(app).get('/search?radiusKm=999');
    expect(res.status).toBe(400);
  });
});

describe('GET /search/suggestions', () => {
  beforeEach(async () => { await cleanup(); });
  afterAll(async () => { await cleanup(); });

  it('returns matching names for prefix (public, no auth)', async () => {
    await setupTestData();
    const res = await request(app).get('/search/suggestions?q=Apfel');
    expect(res.status).toBe(200);
    expect(res.body.suggestions.length).toBeGreaterThan(0);
    res.body.suggestions.forEach((s: string) => {
      expect(s.toLowerCase()).toContain('apfel');
    });
  });

  it('returns empty array for short query (< 2 chars)', async () => {
    const res = await request(app).get('/search/suggestions?q=a');
    expect(res.status).toBe(200);
    expect(res.body.suggestions).toEqual([]);
  });

  it('deduplicates suggestions (set semantics)', async () => {
    await setupTestData();
    const res = await request(app).get('/search/suggestions?q=SearchRouteTest');
    expect(res.status).toBe(200);
    const unique = Array.from(new Set(res.body.suggestions));
    expect(res.body.suggestions).toEqual(unique);
  });

  it('respects custom limit', async () => {
    await setupTestData();
    const res = await request(app).get('/search/suggestions?q=SearchRouteTest&limit=2');
    expect(res.status).toBe(200);
    expect(res.body.suggestions.length).toBeLessThanOrEqual(2);
  });
});
