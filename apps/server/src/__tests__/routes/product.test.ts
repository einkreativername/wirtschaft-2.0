import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { users, groups, userGroups, products, offers } = await import('../../db/schema.js');
const { signAccessToken } = await import('../../lib/auth.js');

const app = createApp();

async function cleanup() {
  await db.delete(offers);
  await db.delete(products);
  await db.delete(userGroups);
  await db.execute(`DELETE FROM wirtschaft2.groups WHERE name LIKE 'Route-Test-Product%' OR name = 'TEST-CATALOG-GROUP' OR name LIKE 'Holzmanufaktur%'`);
  await db.delete(users).where(eq(users.email, 'product-route-test@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'product-route-test2@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'catalog-test@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'catalog-test2@wirtschaft.local'));
}

async function setupTestData() {
  const [user] = await db.insert(users).values({
    email: 'product-route-test@wirtschaft.local',
  }).returning();
  const [group] = await db.insert(groups).values({
    type: 'BUSINESS',
    name: 'Route-Test-Product Tischlerei',
    subcategory: 'HANDWERK',
    isPublic: true,
    isActive: true,
    createdBy: user.id,
  }).returning();
  await db.insert(userGroups).values({
    userId: user.id,
    groupId: group.id,
    roleInGroup: 'OWNER',
    isPrimary: true,
  });
  return { user, group };
}

describe('GET /products (Marketplace, public)', () => {
  beforeEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
  });

  it('returns active products from public groups', async () => {
    const { user, group } = await setupTestData();
    const token = signAccessToken({ sub: String(user.id), role: 'CONSUMER', email: 'product-route-test@wirtschaft.local' });

    // Create 2 products via service
    await db.insert(products).values([
      {
        groupId: group.id, name: 'Route-Test-Product Tisch', slug: 'route-test-product-tisch',
        category: 'MOEBEL', unit: 'stueck', priceCents: 39900, stockQuantity: 1,
        isActive: true, createdBy: user.id,
      },
      {
        groupId: group.id, name: 'Route-Test-Product Stuhl', slug: 'route-test-product-stuhl',
        category: 'MOEBEL', unit: 'stueck', priceCents: 19900, stockQuantity: 5,
        isActive: true, createdBy: user.id,
      },
    ]);

    const res = await request(app)
      .get('/products?category=MOEBEL')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.products.length).toBe(2);
  });

  it('returns 200 without auth (public marketplace)', async () => {
    const { group, user } = await setupTestData();
    await db.insert(products).values({
      groupId: group.id, name: 'Route-Test-Product Beistelltisch', slug: 'route-test-product-beistelltisch',
      category: 'MOEBEL', unit: 'stueck', priceCents: 9900, stockQuantity: 1,
      isActive: true, createdBy: user.id,
    });

    const res = await request(app).get('/products');
    expect(res.status).toBe(200);
    expect(res.body.products.length).toBeGreaterThanOrEqual(1);
  });
});

describe('POST /products (auth + OWNER/STAFF)', () => {
  beforeEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
  });

  it('creates a product when user is OWNER of the group', async () => {
    const { user, group } = await setupTestData();
    const token = signAccessToken({ sub: String(user.id), role: 'CONSUMER', email: 'product-route-test@wirtschaft.local' });

    const res = await request(app)
      .post('/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        groupId: group.id,
        name: 'Route-Test-Product Schreibtisch',
        category: 'MOEBEL',
        unit: 'stueck',
        priceCents: 49900,
        stockQuantity: 3,
      });

    expect(res.status).toBe(201);
    expect(res.body.product.name).toBe('Route-Test-Product Schreibtisch');
    expect(res.body.product.slug).toMatch(/route-test-product-schreibtisch/);
  });

  it('rejects creation if user is not a member of the group (IDOR)', async () => {
    const { group } = await setupTestData();
    const [otherUser] = await db.insert(users).values({
      email: 'product-route-test2@wirtschaft.local',
    }).returning();
    const token = signAccessToken({ sub: String(otherUser.id), role: 'CONSUMER', email: 'product-route-test2@wirtschaft.local' });

    const res = await request(app)
      .post('/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        groupId: group.id,
        name: 'Route-Test-Product Hack',
        category: 'SONSTIGE',
        unit: 'stueck',
        priceCents: 100,
        stockQuantity: 1,
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('rejects creation without auth (401)', async () => {
    const res = await request(app)
      .post('/products')
      .send({
        groupId: 1,
        name: 'X',
        category: 'SONSTIGE',
        unit: 'stueck',
        priceCents: 1,
        stockQuantity: 0,
      });

    expect(res.status).toBe(401);
  });

  it('rejects invalid category with 400', async () => {
    const { user, group } = await setupTestData();
    const token = signAccessToken({ sub: String(user.id), role: 'CONSUMER', email: 'product-route-test@wirtschaft.local' });

    const res = await request(app)
      .post('/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        groupId: group.id,
        name: 'X',
        category: 'INVALID_CATEGORY',
        unit: 'stueck',
        priceCents: 100,
        stockQuantity: 1,
      });

    expect(res.status).toBe(400);
  });
});

describe('GET /products/:id (public detail)', () => {
  beforeEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
  });

  it('returns product by id', async () => {
    const { user, group } = await setupTestData();
    const [product] = await db.insert(products).values({
      groupId: group.id,
      name: 'Route-Test-Product Detail',
      slug: 'route-test-product-detail',
      category: 'WERKZEUG',
      unit: 'stueck',
      priceCents: 8900,
      stockQuantity: 10,
      isActive: true,
      createdBy: user.id,
    }).returning();
    const token = signAccessToken({ sub: String(user.id), role: 'CONSUMER', email: 'product-route-test@wirtschaft.local' });

    const res = await request(app)
      .get(`/products/${product.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.product.id).toBe(product.id);
    expect(res.body.product.name).toBe('Route-Test-Product Detail');
  });

  it('returns 404 for non-existent product', async () => {
    const res = await request(app)
      .get('/products/999999999')
      .set('Authorization', `Bearer ${signAccessToken({ sub: '1', role: 'CONSUMER', email: 'x@x.x' })}`);

    expect(res.status).toBe(404);
  });
});
