import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest';
import request from 'supertest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

process.env.STRIPE_SECRET_KEY = 'sk_test_fake';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_secret_for_webhook_tests';

// Mock paymentService — return the body directly as event (bypass signature-check)
vi.mock('../../modules/payments/paymentService.js', async () => {
  return {
    verifyWebhook: vi.fn((rawBody: string) => JSON.parse(rawBody)),
    createPaymentIntent: vi.fn(),
    retrievePaymentIntent: vi.fn(),
    stripe: {},
  };
});

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { users, groups, userGroups, products, carts, cartItems, orders, payments, stripeWebhookEvents } = await import('../../db/schema.js');

const app = createApp();

async function cleanup() {
  await db.delete(stripeWebhookEvents);
  await db.delete(payments);
  await db.delete(carts);
  await db.delete(cartItems);
  // We can't delete orders directly because they have order_items FK
  await db.execute(`DELETE FROM wirtschaft2.order_items WHERE order_id IN (SELECT id FROM wirtschaft2.orders WHERE consumer_id IN (SELECT id FROM wirtschaft2.users WHERE email = 'webhook-test@wirtschaft.local'))`);
  await db.execute(`DELETE FROM wirtschaft2.orders WHERE consumer_id IN (SELECT id FROM wirtschaft2.users WHERE email = 'webhook-test@wirtschaft.local')`);
  await db.delete(products).where(eq(products.name, 'Webhook-Test-Apfel'));
  await db.delete(groups).where(eq(groups.name, 'Webhook-Test-Hof'));
  await db.delete(userGroups);
  await db.delete(users).where(eq(users.email, 'webhook-test@wirtschaft.local'));
}

async function setupTestData() {
  const [consumer] = await db.insert(users).values({
    email: 'webhook-test@wirtschaft.local',
    firstName: 'Webhook',
    lastName: 'Test',
  }).returning();

  const [group] = await db.insert(groups).values({
    name: 'Webhook-Test-Hof',
    type: 'BUSINESS',
    subcategory: 'LANDWIRTSCHAFT',
    createdBy: consumer.id,
  }).returning();

  const [product] = await db.insert(products).values({
    groupId: group.id,
    name: 'Webhook-Test-Apfel',
    category: 'OBST',
    unit: 'kg',
    priceCents: 1000,
    stockQuantity: 100,
    isActive: true,
    createdBy: consumer.id,
  }).returning();

  return { consumer, group, product };
}

async function createPendingOrder(userId: number, groupId: number, piId: string) {
  const [order] = await db.insert(orders).values({
    consumerId: userId,
    groupId,
    status: 'PENDING',
    subtotalCents: 1000,
    platformFeeCents: 50,
    totalCents: 1050,
    stripePaymentIntentId: piId,
    billingAddress: { name: 'X', street: 'Y', city: 'Z', zip: '1', country: 'DE' },
  }).returning();
  return order;
}

describe('POST /webhooks/stripe', () => {
  beforeEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
  });

  it('returns 400 when stripe-signature header is missing', async () => {
    const res = await request(app)
      .post('/webhooks/stripe')
      .set('Content-Type', 'application/json')
      .send({ type: 'payment_intent.succeeded' });

    expect(res.status).toBe(400);
  });

  it('handles payment_intent.succeeded → order CONFIRMED + payment SUCCEEDED', async () => {
    const { consumer, group } = await setupTestData();
    const piId = 'pi_test_webhook_123';
    const order = await createPendingOrder(consumer.id, group.id, piId);

    const event = {
      id: 'evt_test_1',
      type: 'payment_intent.succeeded',
      data: {
        object: {
          id: piId,
          amount: 1050,
          currency: 'eur',
          latest_charge: 'ch_test_123',
        },
      },
    };

    const res = await request(app)
      .post('/webhooks/stripe')
      .set('stripe-signature', 'fake-sig')
      .set('Content-Type', 'application/json')
      .send(event);

    if (res.status !== 200) {
      console.log('Response body:', res.body);
      console.log('Response status:', res.status);
    }
    expect(res.status).toBe(200);
    expect(res.body.received).toBe(true);

    // Order updated
    const [updated] = await db.select().from(orders).where(eq(orders.id, order.id));
    expect(updated.status).toBe('CONFIRMED');
    expect(updated.confirmedAt).toBeDefined();

    // Payment created
    const [payment] = await db.select().from(payments).where(eq(payments.orderId, order.id));
    expect(payment.status).toBe('SUCCEEDED');
    expect(payment.stripePaymentIntentId).toBe(piId);

    // Event recorded
    const [evt] = await db.select().from(stripeWebhookEvents).where(eq(stripeWebhookEvents.eventId, 'evt_test_1'));
    expect(evt).toBeDefined();
  });

  it('idempotency: second call with same event.id returns idempotent:true without re-processing', async () => {
    const { consumer, group } = await setupTestData();
    const piId = 'pi_test_idempotency_456';
    await createPendingOrder(consumer.id, group.id, piId);

    const event = {
      id: 'evt_test_idempotent',
      type: 'payment_intent.succeeded',
      data: { object: { id: piId, amount: 1050, currency: 'eur' } },
    };

    // First call
    await request(app)
      .post('/webhooks/stripe')
      .set('stripe-signature', 'fake-sig')
      .send(event)
      .expect(200);

    // Second call (same event.id)
    const res = await request(app)
      .post('/webhooks/stripe')
      .set('stripe-signature', 'fake-sig')
      .send(event)
      .expect(200);

    expect(res.body.idempotent).toBe(true);
  });

  it('handles payment_intent.payment_failed → payment FAILED, order stays PENDING', async () => {
    const { consumer, group } = await setupTestData();
    const piId = 'pi_test_failed_789';
    await createPendingOrder(consumer.id, group.id, piId);

    const event = {
      id: 'evt_test_failed',
      type: 'payment_intent.payment_failed',
      data: {
        object: {
          id: piId,
          amount: 1050,
          currency: 'eur',
          last_payment_error: { message: 'Card declined' },
        },
      },
    };

    await request(app)
      .post('/webhooks/stripe')
      .set('stripe-signature', 'fake-sig')
      .send(event)
      .expect(200);

    const [updated] = await db.select().from(orders).where(eq(orders.consumerId, consumer.id));
    expect(updated.status).toBe('PENDING'); // bleibt PENDING

    const [payment] = await db.select().from(payments).where(eq(payments.orderId, updated.id));
    expect(payment.status).toBe('FAILED');
    expect(payment.failureMessage).toBe('Card declined');
  });
});
