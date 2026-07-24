import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { eq, like } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL =
    'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { users, groups, products, pickupLocations } = await import('../../db/schema.js');
const { signAccessToken } = await import('../../lib/auth.js');

const app = createApp();
const PREFIX = 'mod-route-';

async function cleanup() {
  const gs = await db.select({ id: groups.id }).from(groups).where(like(groups.name, `${PREFIX}%`));
  for (const g of gs) {
    await db.delete(pickupLocations).where(eq(pickupLocations.groupId, g.id));
    await db.delete(products).where(eq(products.groupId, g.id));
  }
  await db.delete(groups).where(like(groups.name, `${PREFIX}%`));
  await db.delete(users).where(like(users.email, `${PREFIX}%`));
}

describe('Admin moderation routes', () => {
  let adminToken: string;
  let groupId: number;
  let productId: number;
  let pickupId: number;

  beforeEach(async () => {
    await cleanup();
    const [admin] = await db
      .insert(users)
      .values({ email: `${PREFIX}admin@wirtschaft.local`, role: 'ADMIN', firstName: 'A' })
      .returning();
    const [owner] = await db
      .insert(users)
      .values({ email: `${PREFIX}owner@wirtschaft.local`, role: 'PRODUCER', firstName: 'O' })
      .returning();
    adminToken = signAccessToken({
      sub: String(admin!.id),
      email: admin!.email,
      role: 'ADMIN',
    });

    const [g] = await db
      .insert(groups)
      .values({
        name: `${PREFIX}Hof`,
        type: 'BUSINESS',
        isVerified: false,
        isActive: true,
        createdBy: owner!.id,
        city: 'Berlin',
      })
      .returning();
    groupId = g!.id;

    const [p] = await db
      .insert(products)
      .values({
        groupId,
        name: `${PREFIX}Milch`,
        category: 'MILCHPRODUKTE',
        priceCents: 100,
        createdBy: owner!.id,
      })
      .returning();
    productId = p!.id;

    const [loc] = await db
      .insert(pickupLocations)
      .values({
        groupId,
        name: `${PREFIX}Stand`,
        addressStreet: 'A 1',
        addressCity: 'Berlin',
        addressZip: '10115',
        latitude: 52.5,
        longitude: 13.4,
      })
      .returning();
    pickupId = loc!.id;
  });

  afterAll(async () => {
    await cleanup();
  });

  it('GET /admin/verifications lists pending', async () => {
    const res = await request(app)
      .get('/admin/verifications')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.items.some((i: { id: number }) => i.id === groupId)).toBe(true);
  });

  it('POST /admin/verifications/:id/review approve', async () => {
    const res = await request(app)
      .post(`/admin/verifications/${groupId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'approve', notes: 'OK' });
    expect(res.status).toBe(200);
    expect(res.body.group.isVerified).toBe(true);
  });

  it('POST /admin/verifications/:id/review reject', async () => {
    const res = await request(app)
      .post(`/admin/verifications/${groupId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'reject', notes: 'Nein' });
    expect(res.status).toBe(200);
    expect(res.body.group.isVerified).toBe(false);
    expect(res.body.group.isActive).toBe(false);
  });

  it('PATCH /admin/products/:id hides product', async () => {
    const res = await request(app)
      .patch(`/admin/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(res.status).toBe(200);
    expect(res.body.product.isActive).toBe(false);
  });

  it('DELETE /admin/products/:id soft-deletes', async () => {
    const res = await request(app)
      .delete(`/admin/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(204);
  });

  it('PATCH /admin/pickup-locations/:id toggles', async () => {
    const res = await request(app)
      .patch(`/admin/pickup-locations/${pickupId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(res.status).toBe(200);
    expect(res.body.location.isActive).toBe(false);
  });

  it('GET /admin/products and pickup-locations require auth', async () => {
    const p = await request(app).get('/admin/products');
    const l = await request(app).get('/admin/pickup-locations');
    expect(p.status).toBe(401);
    expect(l.status).toBe(401);
  });
});
