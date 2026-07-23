import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { users, groups, userGroups, products, carts, cartItems } = await import('../../db/schema.js');
const { signAccessToken } = await import('../../lib/auth.js');

const app = createApp();

async function cleanup() {
  await db.delete(cartItems);
  await db.delete(carts);
  await db.delete(products).where(eq(products.name, 'Cart-Route-Test-Apfel'));
  await db.delete(groups).where(eq(groups.name, 'Cart-Route-Test-Hof'));
  await db.delete(userGroups);
  await db.delete(users).where(eq(users.email, 'cart-route-test@wirtschaft.local'));
}

async function setupTestData() {
  const [user] = await db.insert(users).values({
    email: 'cart-route-test@wirtschaft.local',
    firstName: 'Cart',
    lastName: 'Route',
  }).returning();

  const [group] = await db.insert(groups).values({
    name: 'Cart-Route-Test-Hof',
    type: 'BUSINESS',
    subcategory: 'LANDWIRTSCHAFT',
    createdBy: user.id,
  }).returning();

  await db.insert(userGroups).values({
    userId: user.id,
    groupId: group.id,
    roleInGroup: 'OWNER',
    isPrimary: true,
  });

  const [product] = await db.insert(products).values({
    groupId: group.id,
    name: 'Cart-Route-Test-Apfel',
    category: 'OBST',
    unit: 'kg',
    priceCents: 500,
    stockQuantity: 100,
    isActive: true,
    createdBy: user.id,
  }).returning();

  return { user, group, product };
}

describe('Cart API Routes', () => {
  beforeEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
  });

  it('GET /cart without auth → 401', async () => {
    const res = await request(app).get('/cart');
    expect(res.status).toBe(401);
  });

  it('GET /cart with empty cart → { items: [], totalCents: 0 }', async () => {
    const { user } = await setupTestData();
    const token = signAccessToken({ sub: String(user.id), role: 'CONSUMER', email: user.email });

    const res = await request(app).get('/cart').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
    expect(res.body.totalCents).toBe(0);
  });

  it('POST /cart/items → 201 + creates cart + item', async () => {
    const { user, product } = await setupTestData();
    const token = signAccessToken({ sub: String(user.id), role: 'CONSUMER', email: user.email });

    const res = await request(app)
      .post('/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId: product.id, quantity: 2 });

    expect(res.status).toBe(201);
    expect(res.body.quantity).toBe(2);
    expect(res.body.unitPriceCents).toBe(500);
  });

  it('POST /cart/items with invalid productId → 404', async () => {
    const { user } = await setupTestData();
    const token = signAccessToken({ sub: String(user.id), role: 'CONSUMER', email: user.email });

    const res = await request(app)
      .post('/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId: 999999, quantity: 1 });

    expect(res.status).toBe(404);
  });

  it('DELETE /cart → 204 + marks cart as ABANDONED', async () => {
    const { user, product } = await setupTestData();
    const token = signAccessToken({ sub: String(user.id), role: 'CONSUMER', email: user.email });

    // Add item first
    await request(app)
      .post('/cart/items')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId: product.id, quantity: 1 });

    // Clear cart
    const res = await request(app)
      .delete('/cart')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(204);

    // Verify cart is gone
    const getRes = await request(app).get('/cart').set('Authorization', `Bearer ${token}`);
    expect(getRes.body.items).toEqual([]);
  });
});
