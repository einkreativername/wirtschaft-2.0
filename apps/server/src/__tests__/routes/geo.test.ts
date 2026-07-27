import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { users, groups, userGroups, products } = await import('../../db/schema.js');
const { __resetCacheForTesting } = await import('../../lib/cache.js');

const app = createApp();
const mockFetch = vi.fn();

beforeEach(() => {
  mockFetch.mockReset();
  global.fetch = mockFetch as unknown as typeof fetch;
});

afterEach(() => {
  vi.useRealTimers();
});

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

describe('GET /geocode', () => {
  beforeEach(async () => {
    await cleanup();
  });
  afterEach(async () => {
    await cleanup();
  });

  it('returns geocoding results for a query', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [{
        place_id: 123, lat: '53.905', lon: '13.052',
        display_name: 'Demmin, Mecklenburg-Vorpommern, Deutschland',
        type: 'town', importance: 0.7,
      }],
    });

    const res = await request(app).get('/geocode?q=Demmin');
    expect(res.status).toBe(200);
    expect(res.body.results).toHaveLength(1);
    expect(res.body.results[0].displayName).toContain('Demmin');
  });

  it('returns 400 for missing q parameter', async () => {
    const res = await request(app).get('/geocode');
    expect(res.status).toBe(400);
  });

  it('returns 400 for too-short query', async () => {
    const res = await request(app).get('/geocode?q=A');
    expect(res.status).toBe(400);
  });
});

describe('GET /reverse', () => {
  beforeEach(async () => {
    await cleanup();
  });
  afterEach(async () => {
    await cleanup();
  });

  it('returns address for given coordinates', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        place_id: 456, lat: '53.905', lon: '13.052',
        display_name: 'Demmin, Mecklenburg-Vorpommern, Deutschland',
        address: { city: 'Demmin', state: 'Mecklenburg-Vorpommern', country: 'Deutschland', country_code: 'de' },
      }),
    });

    const res = await request(app).get('/reverse?lat=53.905&lng=13.052');
    expect(res.status).toBe(200);
    expect(res.body.result.city).toBe('Demmin');
    expect(res.body.result.countryCode).toBe('de');
  });

  it('returns 400 for invalid lat', async () => {
    const res = await request(app).get('/reverse?lat=99&lng=13');
    expect(res.status).toBe(400);
  });
});

describe('GET /discover', () => {
  beforeEach(async () => {
    await cleanup();
    await __resetCacheForTesting(); // Welle 9-01: Cache zwischen Tests leeren
  });
  afterEach(async () => {
    await cleanup();
  });

  it('returns groups + products within radius', async () => {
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

    const res = await request(app).get('/discover?lat=53.9&lng=13.05&radiusKm=30');

    expect(res.status).toBe(200);
    // Unsere Testdaten müssen dabei sein
    const testGroup = res.body.groups.find((g: any) => g.name === 'Discover-Test Hof mit Produkten');
    expect(testGroup).toBeDefined();
    const testProduct = res.body.products.find((p: any) => p.name === 'Discover-Test Kartoffeln');
    expect(testProduct).toBeDefined();
    expect(res.body.radiusKm).toBe(30);
    expect(res.body.center).toEqual({ lat: 53.9, lng: 13.05 });
  });

  it('respects types=groups filter (no products in result)', async () => {
    const [user] = await db.insert(users).values({
      email: 'discover-test@wirtschaft.local',
    }).returning();

    const [group] = await db.insert(groups).values({
      type: 'BUSINESS',
      name: 'Discover-Test Tischlerei',
      latitude: 53.92, longitude: 13.08,
      isPublic: true, isActive: true, createdBy: user.id,
    }).returning();

    await db.insert(userGroups).values({
      userId: user.id, groupId: group.id, roleInGroup: 'OWNER', isPrimary: true,
    });

    await db.insert(products).values({
      groupId: group.id, name: 'Discover-Test Tisch', slug: 'discover-test-tisch',
      category: 'MOEBEL', unit: 'stueck', priceCents: 39900, stockQuantity: 1,
      isActive: true, createdBy: user.id,
    });

    const res = await request(app).get('/discover?lat=53.9&lng=13.05&radiusKm=30&types=groups');

    expect(res.status).toBe(200);
    const testGroup = res.body.groups.find((g: any) => g.name === 'Discover-Test Tischlerei');
    expect(testGroup).toBeDefined();
    expect(res.body.products).toHaveLength(0);
  });

  it('returns 400 for missing lat/lng', async () => {
    const res = await request(app).get('/discover?radiusKm=50');
    expect(res.status).toBe(400);
  });

  it('returns 400 for radius > 500', async () => {
    const res = await request(app).get('/discover?lat=53.9&lng=13.05&radiusKm=1000');
    expect(res.status).toBe(400);
  });

  it('uses default radiusKm=50 when not provided', async () => {
    const res = await request(app).get('/discover?lat=53.9&lng=13.05');
    expect(res.status).toBe(200);
    expect(res.body.radiusKm).toBe(50);
  });
});
