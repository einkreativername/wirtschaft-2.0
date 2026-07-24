import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { users, groups, userGroups } = await import('../../db/schema.js');
const { signAccessToken } = await import('../../lib/auth.js');

const app = createApp();

async function cleanup() {
  await db.delete(userGroups);
  // Lösche alle Test-Groups: 'Route-Test%' (group.test.ts) + 'TEST-CATALOG-GROUP' (catalog)
  // + 'Holzmanufaktur%' (pre-existing HANDWERK leak from manual testing)
  await db.execute(`DELETE FROM wirtschaft2.groups WHERE name LIKE 'Route-Test%' OR name = 'TEST-CATALOG-GROUP' OR name LIKE 'Holzmanufaktur%'`);
  await db.delete(users).where(eq(users.email, 'group-route-test@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'group-route-test2@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'catalog-test@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'catalog-test2@wirtschaft.local'));
}

describe('POST /groups (Create Group)', () => {
  beforeEach(async () => {
    await cleanup();
    await db.insert(users).values({
      email: 'group-route-test@wirtschaft.local',
      firstName: 'Route',
      lastName: 'Test',
    });
  });

  afterAll(async () => {
    await cleanup();
  });

  it('creates a BUSINESS group (HANDWERK)', async () => {
    const [user] = await db.select().from(users).where(eq(users.email, 'group-route-test@wirtschaft.local')).limit(1);
    const token = signAccessToken({ sub: String(user!.id), role: 'CONSUMER', email: user!.email });

    const res = await request(app)
      .post('/groups')
      .set('Authorization', `Bearer ${token}`)
      .send({
        type: 'BUSINESS',
        name: 'Route-Test-GROUP Tischlerei',
        subcategory: 'HANDWERK',
        city: 'Demmin',
      });

    expect(res.status).toBe(201);
    expect(res.body.group.type).toBe('BUSINESS');
    expect(res.body.group.subcategory).toBe('HANDWERK');
    expect(res.body.group.name).toBe('Route-Test-GROUP Tischlerei');
    expect(res.body.group.slug).toMatch(/route-test-group-tischlerei/);
  });

  it('creates a BUSINESS group (HAUSVERWALTUNG)', async () => {
    const [user] = await db.select().from(users).where(eq(users.email, 'group-route-test@wirtschaft.local')).limit(1);
    const token = signAccessToken({ sub: String(user!.id), role: 'CONSUMER', email: user!.email });

    const res = await request(app)
      .post('/groups')
      .set('Authorization', `Bearer ${token}`)
      .send({
        type: 'BUSINESS',
        name: 'Route-Test-GROUP Hausverwaltung',
        subcategory: 'HAUSVERWALTUNG',
        city: 'Greifswald',
      });

    expect(res.status).toBe(201);
    expect(res.body.group.subcategory).toBe('HAUSVERWALTUNG');
  });

  it('rejects invalid type', async () => {
    const [user] = await db.select().from(users).where(eq(users.email, 'group-route-test@wirtschaft.local')).limit(1);
    const token = signAccessToken({ sub: String(user!.id), role: 'CONSUMER', email: user!.email });

    const res = await request(app)
      .post('/groups')
      .set('Authorization', `Bearer ${token}`)
      .send({ type: 'INVALID', name: 'X' });

    expect(res.status).toBe(400);
  });

  it('rejects BUSINESS + invalid subcategory', async () => {
    const [user] = await db.select().from(users).where(eq(users.email, 'group-route-test@wirtschaft.local')).limit(1);
    const token = signAccessToken({ sub: String(user!.id), role: 'CONSUMER', email: user!.email });

    const res = await request(app)
      .post('/groups')
      .set('Authorization', `Bearer ${token}`)
      .send({ type: 'BUSINESS', name: 'X', subcategory: 'INVALID' });

    expect(res.status).toBe(400);
  });
});

describe('GET /groups/me (Eigene Groups)', () => {
  beforeEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
  });

  it('returns user groups (multi-role)', async () => {
    const [user] = await db.insert(users).values({
      email: 'group-route-test@wirtschaft.local',
    }).returning();
    // Direkt Groups + Memberships anlegen (ohne Service, weil Service schon getestet)
    const [g1] = await db.insert(groups).values({
      type: 'CONSUMER', name: 'Route-Test-GROUP Consumer', createdBy: user.id,
    }).returning();
    const [g2] = await db.insert(groups).values({
      type: 'BUSINESS', name: 'Route-Test-GROUP Tischler', subcategory: 'HANDWERK', createdBy: user.id,
    }).returning();
    await db.insert(userGroups).values([
      { userId: user.id, groupId: g1.id, roleInGroup: 'OWNER', isPrimary: true },
      { userId: user.id, groupId: g2.id, roleInGroup: 'OWNER', isPrimary: false },
    ]);

    const token = signAccessToken({ sub: String(user.id), role: 'CONSUMER', email: 'group-route-test@wirtschaft.local' });
    const res = await request(app)
      .get('/groups/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.groups.length).toBe(2);
    const primary = res.body.groups.find((g: any) => g.isPrimary);
    expect(primary).toBeDefined();
    expect(primary.group.name).toBe('Route-Test-GROUP Consumer');
  });
});

describe('GET /groups (Marketplace)', () => {
  beforeEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
  });

  it('returns public groups filtered by type/subcategory', async () => {
    // Setup: 2 public + 1 private group
    const [user] = await db.insert(users).values({
      email: 'group-route-test@wirtschaft.local',
    }).returning();
    await db.insert(groups).values([
      { type: 'BUSINESS', name: 'Route-Test-GROUP Tischler 1', subcategory: 'HANDWERK', isPublic: true, createdBy: user.id },
      { type: 'BUSINESS', name: 'Route-Test-GROUP Tischler 2', subcategory: 'HANDWERK', isPublic: true, createdBy: user.id },
      { type: 'BUSINESS', name: 'Route-Test-GROUP Bauer', subcategory: 'LANDWIRTSCHAFT', isPublic: true, createdBy: user.id },
      { type: 'BUSINESS', name: 'Route-Test-GROUP Private', subcategory: 'HANDWERK', isPublic: false, createdBy: user.id },
    ]);

    const token = signAccessToken({ sub: String(user.id), role: 'CONSUMER', email: 'group-route-test@wirtschaft.local' });
    const res = await request(app)
      .get('/groups?type=BUSINESS&subcategory=HANDWERK')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    // Unsere 2 Testdaten müssen dabei sein
    const testGroups = res.body.groups.filter((g: any) => g.name.startsWith('Route-Test-GROUP'));
    expect(testGroups.length).toBeGreaterThanOrEqual(2);
    testGroups.forEach((g: any) => {
      expect(g.type).toBe('BUSINESS');
      expect(g.subcategory).toBe('HANDWERK');
      expect(g.isPublic).toBe(true);
    });
  });
});
