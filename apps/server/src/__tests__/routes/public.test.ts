import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import request from 'supertest';
import { eq, like } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL =
    'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { betaSignups, pilotRegions, edgeNodes, users } = await import('../../db/schema.js');

const app = createApp();

const TEST_REGION_SLUG = 'public-regions-test-region';
let testUserId: number;
let testRegionId: number;
let testNodeId: number;

beforeAll(async () => {
  // Vorherige Test-Daten wegräumen
  await db.delete(edgeNodes).where(eq(edgeNodes.name, 'Public-Region-Test-Node'));
  await db.delete(pilotRegions).where(eq(pilotRegions.slug, TEST_REGION_SLUG));

  // Test-User
  const [u] = await db
    .insert(users)
    .values({
      email: 'public-regions-test@wirtschaft.local',
      passwordHash: 'x',
      firstName: 'Public',
      lastName: 'Test',
      role: 'MUNICIPAL',
      emailVerified: true,
    })
    .returning();
  if (!u) throw new Error('failed to create test user');
  testUserId = u.id;

  // Test Pilot-Region (ACTIVE)
  const [r] = await db
    .insert(pilotRegions)
    .values({
      municipalUserId: testUserId,
      name: 'Public Regions Test',
      slug: TEST_REGION_SLUG,
      state: 'BY',
      population: 1234,
      offlineGuaranteeHours: 48,
      status: 'ACTIVE',
    })
    .returning();
  if (!r) throw new Error('failed to create test region');
  testRegionId = r.id;

  // Test Edge-Node mit recent heartbeat (HEALTHY)
  const [n] = await db
    .insert(edgeNodes)
    .values({
      pilotRegionId: testRegionId,
      name: 'Public-Region-Test-Node',
      nodeType: 'MUNICIPAL',
      isActive: true,
      lastHeartbeatAt: new Date(Date.now() - 2 * 60 * 1000), // 2min ago
      lastHeartbeatStatus: 'OK',
    })
    .returning();
  if (!n) throw new Error('failed to create test node');
  testNodeId = n.id;
});

afterAll(async () => {
  await db.delete(edgeNodes).where(eq(edgeNodes.id, testNodeId));
  await db.delete(pilotRegions).where(eq(pilotRegions.id, testRegionId));
  await db.delete(users).where(eq(users.id, testUserId));
  await db.delete(betaSignups).where(like(betaSignups.email, '%public-test%'));
});

describe('Public routes', () => {
  it('POST /public/beta-signup creates lead', async () => {
    const res = await request(app).post('/public/beta-signup').send({
      email: 'public-test@wirtschaft.local',
      name: 'Test',
      roleInterest: 'PRODUCER',
    });
    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.id).toBeTypeOf('number');
  });

  it('POST /public/beta-signup validates email', async () => {
    const res = await request(app).post('/public/beta-signup').send({ email: 'not-an-email' });
    expect(res.status).toBe(400);
  });

  it('GET /public/status returns checks', async () => {
    const res = await request(app).get('/public/status');
    expect([200, 503]).toContain(res.status);
    expect(res.body.service).toBe('wirtschaft-server');
    expect(res.body.checks).toBeDefined();
  });
});

describe('Public regions (#B.12)', () => {
  it('GET /public/regions returns ACTIVE regions incl. test region', async () => {
    const res = await request(app).get('/public/regions');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.regions)).toBe(true);
    const test = res.body.regions.find((r: { slug: string }) => r.slug === TEST_REGION_SLUG);
    expect(test).toBeDefined();
    expect(test.name).toBe('Public Regions Test');
    expect(test.state).toBe('BY');
    expect(test.population).toBe(1234);
    expect(test.offlineGuaranteeHours).toBe(48);
    expect(test.edgeNodeCount).toBeGreaterThanOrEqual(1);
    expect(test.activeEdgeNodeCount).toBeGreaterThanOrEqual(1);
    expect(test.status).toBe('HEALTHY');
    expect(test.lastHeartbeatAt).toBeTypeOf('string');
  });

  it('GET /public/regions excludes non-ACTIVE regions', async () => {
    // Mark test region as PENDING, expect exclusion
    await db.update(pilotRegions).set({ status: 'PENDING' }).where(eq(pilotRegions.id, testRegionId));
    const res = await request(app).get('/public/regions');
    expect(res.status).toBe(200);
    const test = res.body.regions.find((r: { slug: string }) => r.slug === TEST_REGION_SLUG);
    expect(test).toBeUndefined();
    // Restore
    await db.update(pilotRegions).set({ status: 'ACTIVE' }).where(eq(pilotRegions.id, testRegionId));
  });

  it('GET /public/regions/:slug returns detail with edge nodes', async () => {
    const res = await request(app).get(`/public/regions/${TEST_REGION_SLUG}`);
    expect(res.status).toBe(200);
    expect(res.body.region.slug).toBe(TEST_REGION_SLUG);
    expect(res.body.region.status).toBe('HEALTHY');
    expect(Array.isArray(res.body.region.edgeNodes)).toBe(true);
    expect(res.body.region.edgeNodes.length).toBeGreaterThanOrEqual(1);
    const node = res.body.region.edgeNodes[0];
    expect(node.id).toBe(testNodeId);
    expect(node.name).toBe('Public-Region-Test-Node');
    expect(node.nodeType).toBe('MUNICIPAL');
    expect(node.status).toBe('HEALTHY');
    expect(node.minutesSinceLastHeartbeat).toBeGreaterThanOrEqual(1);
  });

  it('GET /public/regions/:slug returns 404 for unknown slug', async () => {
    const res = await request(app).get('/public/regions/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('GET /public/regions/:slug rejects invalid slug format', async () => {
    const res = await request(app).get('/public/regions/INVALID%20SLUG%20WITH%20CAPS');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
  });
});
