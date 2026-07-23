import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

// Set fake Stripe-Keys for module-load
process.env.STRIPE_SECRET_KEY = 'sk_test_fake_key';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_fake';

// Mock paymentService.createPaymentIntent to avoid real Stripe API calls
const mockPaymentIntent = {
  id: 'pi_test_mock_123',
  client_secret: 'pi_test_mock_123_secret_abc',
  amount: 1000,
  currency: 'eur',
  status: 'requires_payment_method',
};

vi.mock('../../payments/paymentService.js', () => ({
  createPaymentIntent: vi.fn(async () => mockPaymentIntent),
  retrievePaymentIntent: vi.fn(),
  verifyWebhook: vi.fn(),
  stripe: {},
}));

const { db } = await import('../../../db/client.js');
const { users, groups, userGroups, products, carts, cartItems, orders, orderItems } = await import('../../../db/schema.js');
const { addItemToCart } = await import('../../cart/cartService.js');
const orderService = await import('../orderService.js');
const { createOrder, applyOrderEvent, getOrderById } = orderService;

async function cleanup() {
  await db.delete(orderItems);
  await db.delete(orders);
  await db.delete(cartItems);
  await db.delete(carts);
  await db.delete(userGroups);
  await db.delete(products).where(eq(products.name, 'Order-Test-Apfel'));
  await db.delete(groups).where(eq(groups.name, 'Order-Test-Hof'));
  await db.delete(users).where(eq(users.email, 'order-test@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'order-test-2@wirtschaft.local'));
}

async function setupTestData() {
  const [consumer] = await db.insert(users).values({
    email: 'order-test@wirtschaft.local',
    firstName: 'Order',
    lastName: 'Test',
  }).returning();

  const [staff] = await db.insert(users).values({
    email: 'order-test-2@wirtschaft.local',
    firstName: 'Staff',
    lastName: 'Test',
  }).returning();

  const [group] = await db.insert(groups).values({
    name: 'Order-Test-Hof',
    type: 'BUSINESS',
    subcategory: 'LANDWIRTSCHAFT',
    createdBy: staff.id,
  }).returning();

  await db.insert(userGroups).values([
    { userId: staff.id, groupId: group.id, roleInGroup: 'OWNER', isPrimary: true },
    { userId: consumer.id, groupId: group.id, roleInGroup: 'MEMBER', isPrimary: true },
  ]);

  const [product] = await db.insert(products).values({
    groupId: group.id,
    name: 'Order-Test-Apfel',
    category: 'OBST',
    unit: 'kg',
    priceCents: 1000, // 10€
    stockQuantity: 100,
    isActive: true,
    createdBy: staff.id,
  }).returning();

  return { consumer, staff, group, product };
}

describe('orderService', () => {
  beforeEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
  });

  describe('createOrder', () => {
    it('throws when no active cart', async () => {
      const { consumer } = await setupTestData();
      await expect(createOrder(consumer.id, {
        billingAddress: { name: 'Test', street: 'Str 1', city: 'Konstanz', zip: '78462', country: 'DE' },
      })).rejects.toThrow(/No active cart/);
    });

    it('throws when cart is empty', async () => {
      const { consumer, group } = await setupTestData();
      // Manually create empty cart
      await db.insert(carts).values({ userId: consumer.id, groupId: group.id, status: 'ACTIVE' });
      await expect(createOrder(consumer.id, {
        billingAddress: { name: 'Test', street: 'Str 1', city: 'Konstanz', zip: '78462', country: 'DE' },
      })).rejects.toThrow(/Cart is empty/);
    });

    it('creates order with correct totals (subtotal + 5% fee)', async () => {
      const { consumer, product } = await setupTestData();

      // Add 2 items to cart
      await addItemToCart(consumer.id, { productId: product.id, quantity: 2 });

      const { order, paymentIntentClientSecret } = await createOrder(consumer.id, {
        billingAddress: { name: 'Test User', street: 'Str 1', city: 'Konstanz', zip: '78462', country: 'DE' },
      });

      expect(order.status).toBe('PENDING');
      expect(order.subtotalCents).toBe(2000);  // 2 * 10€
      expect(order.platformFeeCents).toBe(100); // 5% von 2000
      expect(order.totalCents).toBe(2100);
      expect(order.stripePaymentIntentId).toBe('pi_test_mock_123');
      expect(paymentIntentClientSecret).toBe('pi_test_mock_123_secret_abc');

      // Order-Items created (Snapshot)
      const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
      expect(items).toHaveLength(1);
      expect(items[0].productName).toBe('Order-Test-Apfel');
      expect(items[0].quantity).toBe(2);

      // Cart → CONVERTED
      const [cart] = await db.select().from(carts).where(eq(carts.userId, consumer.id));
      expect(cart.status).toBe('CONVERTED');
      expect(cart.convertedToOrderId).toBe(order.id);
    });
  });

  describe('applyOrderEvent', () => {
    it('PENDING + CONFIRM → CONFIRMED (by staff)', async () => {
      const { consumer, staff, product } = await setupTestData();
      await addItemToCart(consumer.id, { productId: product.id, quantity: 1 });
      const { order } = await createOrder(consumer.id, {
        billingAddress: { name: 'X', street: 'Y', city: 'Z', zip: '1', country: 'DE' },
      });

      const updated = await applyOrderEvent(staff.id, order.id, 'CONFIRM');
      expect(updated.status).toBe('CONFIRMED');
      expect(updated.confirmedAt).toBeDefined();
    });

    it('throws on invalid transition (PENDING + COMPLETE)', async () => {
      const { consumer, staff, product } = await setupTestData();
      await addItemToCart(consumer.id, { productId: product.id, quantity: 1 });
      const { order } = await createOrder(consumer.id, {
        billingAddress: { name: 'X', street: 'Y', city: 'Z', zip: '1', country: 'DE' },
      });

      await expect(applyOrderEvent(staff.id, order.id, 'COMPLETE'))
        .rejects.toThrow(/Invalid transition/);
    });

    it('throws Forbidden when consumer tries CONFIRM (only staff)', async () => {
      const { consumer, product } = await setupTestData();
      await addItemToCart(consumer.id, { productId: product.id, quantity: 1 });
      const { order } = await createOrder(consumer.id, {
        billingAddress: { name: 'X', street: 'Y', city: 'Z', zip: '1', country: 'DE' },
      });

      await expect(applyOrderEvent(consumer.id, order.id, 'CONFIRM'))
        .rejects.toThrow(/Only group staff/);
    });

    it('consumer can CANCEL their own order', async () => {
      const { consumer, product } = await setupTestData();
      await addItemToCart(consumer.id, { productId: product.id, quantity: 1 });
      const { order } = await createOrder(consumer.id, {
        billingAddress: { name: 'X', street: 'Y', city: 'Z', zip: '1', country: 'DE' },
      });

      const updated = await applyOrderEvent(consumer.id, order.id, 'CANCEL');
      expect(updated.status).toBe('CANCELED');
    });
  });

  describe('getOrderById', () => {
    it('returns order with items for owner (consumer)', async () => {
      const { consumer, product } = await setupTestData();
      await addItemToCart(consumer.id, { productId: product.id, quantity: 1 });
      const { order } = await createOrder(consumer.id, {
        billingAddress: { name: 'X', street: 'Y', city: 'Z', zip: '1', country: 'DE' },
      });

      const result = await getOrderById(consumer.id, order.id);
      expect(result).not.toBeNull();
      expect(result!.id).toBe(order.id);
      expect(result!.items).toHaveLength(1);
    });

    it('returns null for unauthorized user (IDOR)', async () => {
      const { consumer, product } = await setupTestData();
      await addItemToCart(consumer.id, { productId: product.id, quantity: 1 });
      const { order } = await createOrder(consumer.id, {
        billingAddress: { name: 'X', street: 'Y', city: 'Z', zip: '1', country: 'DE' },
      });

      // Random other user — create one
      const [randomUser] = await db.insert(users).values({
        email: 'random@wirtschaft.local',
        firstName: 'Random',
        lastName: 'User',
      }).returning();

      const result = await getOrderById(randomUser.id, order.id);
      expect(result).toBeNull();

      // Cleanup
      await db.delete(users).where(eq(users.email, 'random@wirtschaft.local'));
    });
  });
});
