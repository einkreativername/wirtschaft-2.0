/**
 * Email-Service Test (Welle 7 Plan 05)
 * Testet das Verhalten ohne tatsächliches Versenden (dev/test mock).
 */
import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { sql } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@localhost:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
const { users, groups, products, orders, orderItems } = await import('../../../db/schema.js');
const { emailService } = await import('../emailService.js');
const { sendEmail } = await import('../../../lib/email.js');

async function cleanup() {
  await db.execute(sql`
    DELETE FROM wirtschaft2.order_items WHERE order_id IN (SELECT id FROM wirtschaft2.orders WHERE consumer_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'email-test%'));
    DELETE FROM wirtschaft2.orders WHERE consumer_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'email-test%');
    DELETE FROM wirtschaft2.products WHERE name LIKE 'EmailTest%';
    DELETE FROM wirtschaft2.user_groups WHERE user_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'email-test%');
    DELETE FROM wirtschaft2.groups WHERE name LIKE 'EmailTest%';
    DELETE FROM wirtschaft2.users WHERE email LIKE 'email-test%';
  `);
}

async function setupOrder() {
  const [user] = await db.insert(users).values({
    email: 'email-test@wirtschaft.local',
  }).returning();
  const [producer] = await db.insert(users).values({
    email: 'email-test-producer@wirtschaft.local',
  }).returning();
  const [group] = await db.insert(groups).values({
    name: 'EmailTest Hof', type: 'BUSINESS', subcategory: 'LANDWIRTSCHAFT',
    createdBy: producer.id,
  } as any).returning();
  const [product] = await db.insert(products).values({
    groupId: group.id, name: 'EmailTest Apfel', category: 'OBST', unit: 'kg',
    priceCents: 500, stockQuantity: 10, isActive: true, createdBy: producer.id,
  } as any).returning();
  const [order] = await db.insert(orders).values({
    consumerId: user.id, groupId: group.id, status: 'PENDING',
    subtotalCents: 500, totalCents: 525, platformFeeCents: 25, currency: 'EUR',
    billingAddress: { name: 'T', street: 'S', city: 'C', zip: '1', country: 'DE' },
  } as any).returning();
  await db.insert(orderItems).values({
    orderId: order.id, productId: product.id, productName: 'A',
    quantity: 1, unitPriceCents: 500, totalCents: 500,
  });
  return { user, producer, group, product, order };
}

describe('emailService', () => {
  beforeEach(async () => { await cleanup(); });
  afterAll(async () => { await cleanup(); });

  it('sendEmail in dev mode is mocked (no external call)', async () => {
    const result = await sendEmail({
      to: 'test@example.com',
      subject: 'Test',
      text: 'Hello',
      html: '<p>Hello</p>',
    });
    expect(result.sent).toBe(true);
    expect(result.mocked).toBe(true);
  });

  it('onOrderConfirmed does not throw for valid order', async () => {
    const { order } = await setupOrder();
    await expect(emailService.onOrderConfirmed(order.id)).resolves.not.toThrow();
  });

  it('onOrderReady does not throw for valid order', async () => {
    const { order } = await setupOrder();
    await expect(emailService.onOrderReady(order.id)).resolves.not.toThrow();
  });

  it('onOrderCompleted does not throw for valid order', async () => {
    const { order } = await setupOrder();
    await expect(emailService.onOrderCompleted(order.id)).resolves.not.toThrow();
  });

  it('onOrderCanceled does not throw for valid order', async () => {
    const { order } = await setupOrder();
    await expect(emailService.onOrderCanceled(order.id)).resolves.not.toThrow();
  });

  it('onPaymentFailed does not throw for valid order', async () => {
    const { order } = await setupOrder();
    await expect(emailService.onPaymentFailed(order.id)).resolves.not.toThrow();
  });

  it('onNewOrder does not throw for valid order', async () => {
    const { order } = await setupOrder();
    await expect(emailService.onNewOrder(order.id)).resolves.not.toThrow();
  });

  it('onOrderConfirmed handles non-existent order gracefully', async () => {
    await expect(emailService.onOrderConfirmed(999999)).resolves.not.toThrow();
  });
});
