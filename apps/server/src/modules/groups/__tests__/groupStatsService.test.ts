import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { users, groups, userGroups, products, carts, cartItems, orders, orderItems } = await import('../../../db/schema.js');
const { getGroupStats } = await import('../groupStatsService.js');
const { addItemToCart } = await import('../../cart/cartService.js');
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const orderService = await import('../../orders/orderService.js');
const { createOrder } = orderService;

// Mock paymentService
const mockPaymentIntent = {
  id: 'pi_test_stats',
  client_secret: 'pi_test_stats_secret',
  amount: 1000,
  currency: 'eur',
  status: 'requires_payment_method',
};
import { vi } from 'vitest';
vi.mock('../../payments/paymentService.js', () => ({
  createPaymentIntent: vi.fn(async () => mockPaymentIntent),
  retrievePaymentIntent: vi.fn(),
  verifyWebhook: vi.fn(),
  stripe: {},
}));

async function cleanup() {
  await db.delete(orderItems);
  await db.execute(`DELETE FROM wirtschaft2.orders WHERE consumer_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'stats-test%')`);
  await db.delete(cartItems);
  await db.delete(carts);
  await db.delete(products).where(eq(products.name, 'Stats-Test-Apfel'));
  await db.delete(userGroups);
  await db.delete(groups).where(eq(groups.name, 'Stats-Test-Hof'));
  await db.delete(users).where(eq(users.email, 'stats-test@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'stats-test-2@wirtschaft.local'));
}

async function setupTestData() {
  const [consumer] = await db.insert(users).values({
    email: 'stats-test@wirtschaft.local',
    firstName: 'Stats',
    lastName: 'Consumer',
  }).returning();
  const [staff] = await db.insert(users).values({
    email: 'stats-test-2@wirtschaft.local',
    firstName: 'Stats',
    lastName: 'Staff',
  }).returning();

  const [group] = await db.insert(groups).values({
    name: 'Stats-Test-Hof',
    type: 'BUSINESS',
    subcategory: 'LANDWIRTSCHAFT',
    createdBy: staff.id,
  }).returning();

  await db.insert(userGroups).values({
    userId: staff.id, groupId: group.id, roleInGroup: 'OWNER', isPrimary: true,
  });

  const [product] = await db.insert(products).values({
    groupId: group.id, name: 'Stats-Test-Apfel', category: 'OBST', unit: 'kg',
    priceCents: 1000, stockQuantity: 100, isActive: true, createdBy: staff.id,
  }).returning();

  return { consumer, staff, group, product };
}

describe('groupStatsService', () => {
  beforeEach(async () => { await cleanup(); });
  afterAll(async () => { await cleanup(); });

  it('throws when user is not staff', async () => {
    const { consumer, group } = await setupTestData();
    await expect(getGroupStats(consumer.id, group.id)).rejects.toThrow(/Staff role/);
  });

  it('returns zero-stats for empty group', async () => {
    const { staff, group } = await setupTestData();
    const stats = await getGroupStats(staff.id, group.id);
    expect(stats.revenue30dCents).toBe(0);
    expect(stats.orderCount30d).toBe(0);
    expect(stats.productCount).toBe(1); // the test-product we just created
    expect(stats.customerCount).toBe(0);
  });

  it('returns correct stats after 1 order', async () => {
    const { consumer, staff, product } = await setupTestData();
    await addItemToCart(consumer.id, { productId: product.id, quantity: 1 });
    await createOrder(consumer.id, {
      billingAddress: { name: 'X', street: 'Y', city: 'Z', zip: '1', country: 'DE' },
    });

    const stats = await getGroupStats(staff.id, (await db.select().from(groups).where(eq(groups.name, 'Stats-Test-Hof')))[0].id);
    expect(stats.revenue30dCents).toBe(1050); // 1000 + 5% fee
    expect(stats.orderCount30d).toBe(1);
    expect(stats.customerCount).toBe(1);
    expect(stats.topProducts.length).toBe(1);
    expect(stats.topProducts[0].productName).toBe('Stats-Test-Apfel');
  });
});
