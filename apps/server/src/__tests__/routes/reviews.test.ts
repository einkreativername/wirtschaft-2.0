import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { sql } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@localhost:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { users, groups, products, orders, orderItems } = await import('../../db/schema.js');
const { signAccessToken } = await import('../../lib/auth.js');

const app = createApp();

async function cleanup() {
  await db.execute(sql`
    DELETE FROM wirtschaft2.reviews WHERE user_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'review-route-test%');
    DELETE FROM wirtschaft2.order_items WHERE order_id IN (SELECT id FROM wirtschaft2.orders WHERE consumer_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'review-route-test%'));
    DELETE FROM wirtschaft2.orders WHERE consumer_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'review-route-test%');
    DELETE FROM wirtschaft2.products WHERE name LIKE 'ReviewRouteTest%';
    DELETE FROM wirtschaft2.user_groups WHERE user_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'review-route-test%');
    DELETE FROM wirtschaft2.groups WHERE name LIKE 'ReviewRouteTest%';
    DELETE FROM wirtschaft2.users WHERE email LIKE 'review-route-test%';
  `);
}

async function setupOrder() {
  const [user] = await db.insert(users).values({
    email: 'review-route-test@wirtschaft.local',
  }).returning();
  const [producer] = await db.insert(users).values({
    email: 'review-route-test-producer@wirtschaft.local',
  }).returning();
  const [group] = await db.insert(groups).values({
    name: 'ReviewRouteTest Hof',
    type: 'BUSINESS',
    subcategory: 'LANDWIRTSCHAFT',
    createdBy: producer.id,
  } as any).returning();
  const [product] = await db.insert(products).values({
    groupId: group.id,
    name: 'ReviewRouteTest Apfel',
    category: 'OBST',
    unit: 'kg',
    priceCents: 500,
    stockQuantity: 100,
    isActive: true,
    createdBy: producer.id,
  } as any).returning();
  const [order] = await db.insert(orders).values({
    consumerId: user.id,
    groupId: group.id,
    status: 'COMPLETED',
    subtotalCents: 500,
    totalCents: 525,
    platformFeeCents: 25,
    currency: 'EUR',
    billingAddress: { name: 'T', street: 'S', city: 'C', zip: '1', country: 'DE' },
  } as any).returning();
  await db.insert(orderItems).values({
    orderId: order.id, productId: product.id, productName: 'A',
    quantity: 1, unitPriceCents: 500, totalCents: 500,
  });
  return { user, producer, group, product, order };
}

describe('Review-Routes', () => {
  beforeEach(async () => { await cleanup(); });
  afterAll(async () => { await cleanup(); });

  describe('GET /products/:id/rating', () => {
    it('returns empty rating for product without reviews', async () => {
      const { product } = await setupOrder();
      const res = await request(app).get(`/products/${product.id}/rating`);
      expect(res.status).toBe(200);
      expect(res.body.rating.reviewCount).toBe(0);
    });
  });

  describe('GET /products/:id/reviews', () => {
    it('returns empty list for product without reviews', async () => {
      const { product } = await setupOrder();
      const res = await request(app).get(`/products/${product.id}/reviews`);
      expect(res.status).toBe(200);
      expect(res.body.items).toEqual([]);
      expect(res.body.total).toBe(0);
    });
  });

  describe('POST /products/:id/reviews', () => {
    it('requires auth (401)', async () => {
      const { product } = await setupOrder();
      const res = await request(app)
        .post(`/products/${product.id}/reviews`)
        .send({ productId: product.id, orderId: 1, rating: 5 });
      expect(res.status).toBe(401);
    });

    it('rejects rating out of range (400)', async () => {
      const { user, product, order } = await setupOrder();
      const token = signAccessToken({ sub: String(user.id), role: 'CONSUMER', email: user.email });
      const res = await request(app)
        .post(`/products/${product.id}/reviews`)
        .set('Authorization', `Bearer ${token}`)
        .send({ productId: product.id, orderId: order.id, rating: 6 });
      expect(res.status).toBe(400);
    });

    it('rejects review for non-completed order (400)', async () => {
      const { user, product, order } = await setupOrder();
      // change to PENDING
      await db.execute(sql`UPDATE wirtschaft2.orders SET status = 'PENDING' WHERE id = ${order.id}`);
      const token = signAccessToken({ sub: String(user.id), role: 'CONSUMER', email: user.email });
      const res = await request(app)
        .post(`/products/${product.id}/reviews`)
        .set('Authorization', `Bearer ${token}`)
        .send({ productId: product.id, orderId: order.id, rating: 5 });
      expect(res.status).toBe(400);
    });

    it('creates review for completed order (201)', async () => {
      const { user, product, order } = await setupOrder();
      const token = signAccessToken({ sub: String(user.id), role: 'CONSUMER', email: user.email });
      const res = await request(app)
        .post(`/products/${product.id}/reviews`)
        .set('Authorization', `Bearer ${token}`)
        .send({ productId: product.id, orderId: order.id, rating: 5, title: 'Top', body: 'Lecker' });
      expect(res.status).toBe(201);
      expect(res.body.review.rating).toBe(5);
    });
  });
});
