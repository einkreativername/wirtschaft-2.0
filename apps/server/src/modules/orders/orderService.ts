/**
 * Order-Service (Welle 5 Plan 04)
 *
 * Orchestriert: Cart → Stripe-PaymentIntent → DB-Order
 * State-Machine: siehe orderStateMachine.ts
 *
 * IDOR-Sicherheit:
 * - Consumer: kann nur eigene Orders sehen/cancel
 * - Group-Staff (OWNER/STAFF): kann Orders der Group sehen + status ändern
 * - Admin: full access (umgesetzt in Welle 10 via adminService)
 */
import { db } from '../../db/client.js';
import { orders, orderItems, carts, cartItems, products, userGroups, orderStatusHistory } from '../../db/schema.js';
import { eq, and, desc, sql } from 'drizzle-orm';
import { z } from 'zod';
import { createPaymentIntent } from '../payments/paymentService.js';
import { emailService } from '../notifications/emailService.js';
import { wsEmit } from '../../lib/websocket.js';
import { applyTransition, type OrderEvent, type OrderStatus } from './orderStateMachine.js';
import { logger } from '../../lib/logger.js';

const PLATFORM_FEE_PERCENT = 5;

export class OrderNotFoundError extends Error {
  constructor(message = 'Order not found') {
    super(message);
    this.name = 'OrderNotFoundError';
  }
}
export class OrderForbiddenError extends Error {
  constructor(message = 'Not authorized for this order') {
    super(message);
    this.name = 'OrderForbiddenError';
  }
}
export class OrderBadRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OrderBadRequestError';
  }
}

const createOrderSchema = z.object({
  billingAddress: z.object({
    name: z.string().min(1).max(255),
    street: z.string().min(1).max(255),
    city: z.string().min(1).max(128),
    zip: z.string().min(1).max(16),
    country: z.string().min(2).max(2).default('DE'),
  }),
  notes: z.string().max(500).optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

/**
 * Erstellt eine Order aus dem aktiven Cart:
 * 1. Cart + Items laden
 * 2. Subtotal + Platform-Fee berechnen
 * 3. Stripe-PaymentIntent erstellen
 * 4. Order (PENDING) + Order-Items anlegen
 * 5. Cart → CONVERTED
 * 6. Returns: { order, paymentIntentClientSecret }
 */
export async function createOrder(userId: number, input: CreateOrderInput) {
  // 1. Load active cart with items
  const [cart] = await db.select()
    .from(carts)
    .where(and(eq(carts.userId, userId), eq(carts.status, 'ACTIVE')))
    .limit(1);
  if (!cart) throw new OrderBadRequestError('No active cart');

  const items = await db.select({
    productId: cartItems.productId,
    productName: products.name,
    quantity: cartItems.quantity,
    unitPriceCents: cartItems.unitPriceCents,
  })
    .from(cartItems)
    .innerJoin(products, eq(products.id, cartItems.productId))
    .where(eq(cartItems.cartId, cart.id));

  if (items.length === 0) throw new OrderBadRequestError('Cart is empty');

  // 2. Calculate totals
  const subtotalCents = items.reduce((s, i) => s + i.unitPriceCents * i.quantity, 0);
  const platformFeeCents = Math.round(subtotalCents * (PLATFORM_FEE_PERCENT / 100));
  const totalCents = subtotalCents + platformFeeCents;

  // 3. Create Stripe-PaymentIntent
  const pi = await createPaymentIntent({
    amountCents: totalCents,
    metadata: {
      userId: String(userId),
      groupId: String(cart.groupId),
      cartId: String(cart.id),
    },
  });

  // 4. Create Order (PENDING)
  const [order] = await db.insert(orders)
    .values({
      consumerId: userId,
      groupId: cart.groupId,
      status: 'PENDING',
      subtotalCents,
      platformFeeCents,
      totalCents,
      stripePaymentIntentId: pi.id,
      billingAddress: input.billingAddress,
      notes: input.notes,
    })
    .returning();

  // 5. Create Order-Items (Snapshot)
  await db.insert(orderItems)
    .values(items.map((i) => ({
      orderId: order.id,
      productId: i.productId,
      productName: i.productName,
      quantity: i.quantity,
      unitPriceCents: i.unitPriceCents,
      totalCents: i.unitPriceCents * i.quantity,
    })));

  // 6. Mark cart as CONVERTED
  await db.update(carts)
    .set({ status: 'CONVERTED', convertedToOrderId: order.id, updatedAt: new Date() })
    .where(eq(carts.id, cart.id));

  logger.info({ orderId: order.id, userId, totalCents, piId: pi.id }, 'Order created');

  return { order, paymentIntentClientSecret: pi.client_secret };
}

/**
 * Wendet ein State-Machine-Event auf eine Order an.
 * Authorization:
 * - CANCEL durch Consumer (eigene Order) ODER Group-Staff
 * - CONFIRM/START_PREPARING/MARK_READY/COMPLETE nur durch Group-Staff
 * - REFUND nur durch Admin (umgesetzt in Welle 10 via Stripe Webhook charge.refunded
 *   + adminService.setOrderStatus)
 */
export async function applyOrderEvent(userId: number, orderId: number, event: OrderEvent) {
  // 1. Load order
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) throw new OrderNotFoundError();

  // 2. Verify authorization
  const isConsumer = order.consumerId === userId;
  let isStaff = false;
  if (!isConsumer) {
    const [membership] = await db.select().from(userGroups)
      .where(and(eq(userGroups.userId, userId), eq(userGroups.groupId, order.groupId)))
      .limit(1);
    isStaff = !!membership && ['OWNER', 'STAFF'].includes(membership.roleInGroup);
  }
  if (!isConsumer && !isStaff) {
    throw new OrderForbiddenError();
  }

  // 3. Consumer darf nur CANCEL
  if (isConsumer && !isStaff && event !== 'CANCEL') {
    throw new OrderForbiddenError('Only group staff can perform this action');
  }

  // 4. Apply state machine
  const newStatus = applyTransition(order.status as OrderStatus, event);

  // 5. Update order (with relevant timestamp)
  // Partial-Update-Objekt für Drizzle — Typ wird vom Schema abgeleitet
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Drizzle-Partial-Update-Pattern
  const updateValues: any = { status: newStatus, updatedAt: new Date() };
  if (newStatus === 'CONFIRMED') updateValues.confirmedAt = new Date();
  if (newStatus === 'COMPLETED') updateValues.completedAt = new Date();
  if (newStatus === 'CANCELED') updateValues.canceledAt = new Date();

  const [updated] = await db.update(orders)
    .set(updateValues)
    .where(eq(orders.id, orderId))
    .returning();

  // 6. History-Entry (Welle 7 Plan 04)
  await db.insert(orderStatusHistory).values({
    orderId,
    status: newStatus,
    event,
    actorId: userId,
  });

  logger.info({ orderId, from: order.status, to: newStatus, event, userId }, 'Order state-transition');

  // 7. Email-Notification (Welle 7 Plan 05) — non-blocking, fire-and-forget
  triggerOrderEmail(orderId, newStatus).catch((err) => {
    logger.error({ err, orderId, status: newStatus }, 'Order email failed');
  });

  // 8. WebSocket-Broadcast (Welle 9-03) — Producer + Consumer bekommen Update live
  const { userGroups: ug } = await import('../../db/schema.js');
  const staffRows = await db
    .select({ userId: ug.userId })
    .from(ug)
    .where(eq(ug.groupId, order.groupId));
  wsEmit.orderStatusChanged(orderId, order.consumerId, staffRows.map((r) => r.userId), {
    orderId,
    status: newStatus,
    event,
    at: new Date().toISOString(),
  });

  return updated;
}

/**
 * Mappt Order-Status auf Email-Notification (non-blocking).
 */
async function triggerOrderEmail(orderId: number, status: string) {
  try {
    if (status === 'CONFIRMED') await emailService.onOrderConfirmed(orderId);
    else if (status === 'READY') await emailService.onOrderReady(orderId);
    else if (status === 'COMPLETED') await emailService.onOrderCompleted(orderId);
    else if (status === 'CANCELED') await emailService.onOrderCanceled(orderId);
  } catch (err) {
    logger.error({ err, orderId, status }, 'Email trigger failed');
  }
}

/**
 * Liefert die Status-History einer Order.
 */
export async function getOrderStatusHistory(orderId: number) {
  return db
    .select()
    .from(orderStatusHistory)
    .where(eq(orderStatusHistory.orderId, orderId))
    .orderBy(orderStatusHistory.createdAt);
}

/**
 * Liefert eine Order mit Items + Authorization-Check.
 * Returns null wenn nicht authorized (404 für IDOR-Sicherheit).
 */
export async function getOrderById(userId: number, orderId: number) {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) return null;

  // IDOR-Check
  const isConsumer = order.consumerId === userId;
  let isStaff = false;
  if (!isConsumer) {
    const [membership] = await db.select().from(userGroups)
      .where(and(eq(userGroups.userId, userId), eq(userGroups.groupId, order.groupId)))
      .limit(1);
    isStaff = !!membership && ['OWNER', 'STAFF'].includes(membership.roleInGroup);
  }
  if (!isConsumer && !isStaff) return null;

  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  return { ...order, items };
}

/**
 * Listet Orders des Users (Consumer-View) mit optionalem Status-Filter.
 */
export async function listOrdersForUser(userId: number, statusFilter?: OrderStatus) {
  return db.select({
    id: orders.id,
    groupId: orders.groupId,
    groupName: sql<string>`(SELECT name FROM wirtschaft2.groups WHERE id = ${orders.groupId})`.as('group_name'),
    status: orders.status,
    totalCents: orders.totalCents,
    itemCount: sql<number>`(SELECT COUNT(*) FROM wirtschaft2.order_items WHERE order_id = ${orders.id})`.as('item_count'),
    createdAt: orders.createdAt,
  })
    .from(orders)
    .where(and(
      eq(orders.consumerId, userId),
      statusFilter ? eq(orders.status, statusFilter) : undefined,
    ))
    .orderBy(desc(orders.createdAt))
    .limit(100);
}

/**
 * Listet Orders einer Group (Producer-View), nur für Staff.
 */
export async function listOrdersForGroup(userId: number, groupId: number, statusFilter?: OrderStatus) {
  // IDOR-Check: Staff-Authorization
  const [membership] = await db.select().from(userGroups)
    .where(and(eq(userGroups.userId, userId), eq(userGroups.groupId, groupId)))
    .limit(1);
  if (!membership || !['OWNER', 'STAFF'].includes(membership.roleInGroup)) {
    throw new OrderForbiddenError('Staff role required');
  }

  return db.select({
    id: orders.id,
    consumerId: orders.consumerId,
    consumerName: sql<string>`(SELECT CONCAT(first_name, ' ', last_name) FROM wirtschaft2.users WHERE id = ${orders.consumerId})`.as('consumer_name'),
    status: orders.status,
    totalCents: orders.totalCents,
    itemCount: sql<number>`(SELECT COUNT(*) FROM wirtschaft2.order_items WHERE order_id = ${orders.id})`.as('item_count'),
    createdAt: orders.createdAt,
  })
    .from(orders)
    .where(and(
      eq(orders.groupId, groupId),
      statusFilter ? eq(orders.status, statusFilter) : undefined,
    ))
    .orderBy(desc(orders.createdAt))
    .limit(200);
}
