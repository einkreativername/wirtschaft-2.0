import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { eq, like } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL =
    'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { users, groups } = await import('../../db/schema.js');
const { signAccessToken } = await import('../../lib/auth.js');

const app = createApp();
const PREFIX = 'admin-route-';

async function cleanup() {
  await db.delete(groups).where(like(groups.name, `${PREFIX}%`));
  await db.delete(users).where(like(users.email, `${PREFIX}%`));
}

function token(user: { id: number; email: string; role: string }) {
  return signAccessToken({
    sub: String(user.id),
    email: user.email,
    role: user.role as 'ADMIN' | 'CONSUMER',
  });
}

describe('Admin routes', () => {
  let admin: { id: number; email: string; role: string };
  let consumer: { id: number; email: string; role: string };
  let adminToken: string;
  let consumerToken: string;

  beforeEach(async () => {
    await cleanup();
    const [a] = await db
      .insert(users)
      .values({
        email: `${PREFIX}admin@wirtschaft.local`,
        firstName: 'Admin',
        role: 'ADMIN',
        isActive: true,
        onboarded: true,
      })
      .returning();
    const [c] = await db
      .insert(users)
      .values({
        email: `${PREFIX}user@wirtschaft.local`,
        firstName: 'User',
        role: 'CONSUMER',
        isActive: true,
        onboarded: true,
      })
      .returning();
    admin = a!;
    consumer = c!;
    adminToken = token(admin);
    consumerToken = token(consumer);

    await db.insert(groups).values({
      name: `${PREFIX}Hof`,
      type: 'BUSINESS',
      isVerified: false,
      isActive: true,
      createdBy: consumer.id,
    });
  });

  afterAll(async () => {
    await cleanup();
  });

  it('rejects unauthenticated requests', async () => {
    const res = await request(app).get('/admin/stats');
    expect(res.status).toBe(401);
  });

  it('rejects non-ADMIN role with 403', async () => {
    const res = await request(app)
      .get('/admin/stats')
      .set('Authorization', `Bearer ${consumerToken}`);
    expect(res.status).toBe(403);
  });

  it('GET /admin/stats returns KPIs for ADMIN', async () => {
    const res = await request(app)
      .get('/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      totalUsers: expect.any(Number),
      totalProducers: expect.any(Number),
      orders30d: expect.any(Number),
      revenue30dCents: expect.any(Number),
      pendingVerifications: expect.any(Number),
    });
  });

  it('GET /admin/users lists users with filter', async () => {
    const res = await request(app)
      .get(`/admin/users?q=${PREFIX}&role=CONSUMER`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.users.length).toBeGreaterThanOrEqual(1);
    expect(res.body.users.every((u: { role: string }) => u.role === 'CONSUMER')).toBe(true);
  });

  it('PATCH /admin/users/:id deactivates user', async () => {
    const res = await request(app)
      .patch(`/admin/users/${consumer.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(res.status).toBe(200);
    expect(res.body.user.isActive).toBe(false);
  });

  it('POST /admin/users/bulk-active updates multiple', async () => {
    const res = await request(app)
      .post('/admin/users/bulk-active')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ userIds: [consumer.id], isActive: false });
    expect(res.status).toBe(200);
    expect(res.body.updated).toBe(1);
  });

  it('DELETE /admin/users/:id soft-deletes', async () => {
    const res = await request(app)
      .delete(`/admin/users/${consumer.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(204);

    const get = await request(app)
      .get(`/admin/users/${consumer.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(get.status).toBe(404);
  });

  it('POST /admin/users/:id/status changes user status', async () => {
    // Frischen Consumer für diesen Test anlegen
    const [c] = await db
      .insert(users)
      .values({
        email: `status-test-${Date.now()}@test.local`,
        role: 'CONSUMER',
        firstName: 'Status',
      })
      .returning();
    const res = await request(app)
      .post(`/admin/users/${c!.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ to: 'SUSPENDED', reason: 'unit test' });
    expect(res.status).toBe(200);
    expect(res.body.toStatus).toBe('SUSPENDED');
    expect(res.body.user.isActive).toBe(false);

    // Cleanup
    await db.delete(users).where(eq(users.id, c!.id));
  });

  it('GET /admin/audit-log returns entries for the actor', async () => {
    const res = await request(app)
      .get(`/admin/audit-log?actorId=${admin.id}&limit=10`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.entries).toBeDefined();
    expect(res.body.total).toBeGreaterThanOrEqual(0);
  });

  it('GET /admin/activity returns feed', async () => {
    const res = await request(app)
      .get('/admin/activity?limit=5')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.activity)).toBe(true);
  });

  it('PATCH /admin/groups/:id/verify verifies group', async () => {
    const [g] = await db
      .select()
      .from(groups)
      .where(eq(groups.name, `${PREFIX}Hof`))
      .limit(1);
    const res = await request(app)
      .patch(`/admin/groups/${g!.id}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isVerified: true });
    expect(res.status).toBe(200);
    expect(res.body.group.isVerified).toBe(true);
  });
});
