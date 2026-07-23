# Welle 5 Plan 04: Cart + Checkout + Stripe (REVENUE)

> **Status:** 🟡 TODO | **Repo:** wirtschaft-2.0/apps/server + apps/webapp | **Aufwand:** 3-5 Tage | **Priorität:** HIGH (REVENUE)
> **Spec:** (zu erstellen in `docs/superpowers/specs/2026-07-24--cart-checkout.md`)
> **Issue-Reference:** #5.1, #5.2, #5.3, #5.4, #5.5, #5.6, #5.7 in `backlog-addendum.md`
> **Plan-Refresh:** 2026-07-24 — komplett neu für Monorepo+Group-Architektur. Cart ist Single-Producer (nicht Multi-Producer, vereinfacht). Stripe PaymentIntents mit Webhook-Idempotency (Welle 2 Plan 10).

## Goal

Vollständiger Cart→Checkout→Payment→Order-Flow: Cart-Storage (Backend-persistent), Multi-Item pro Group, Order-Creation mit Stripe-PaymentIntent, Webhook-Handler mit Idempotency-Key, Order-Confirmation-Page, Order-History. **REVENUE-CRITICAL**.

## Architektur (Soll)

```
apps/server/src/
├── modules/cart/
│   ├── cartService.ts                # Cart-CRUD (DB-persistent, nicht localStorage)
│   └── __tests__/cartService.test.ts (8 Tests)
├── modules/orders/
│   ├── orderService.ts               # Order-Create + State-Machine + Stripe-PaymentIntent
│   ├── orderStateMachine.ts          # PENDING → CONFIRMED → PREPARING → READY → COMPLETED
│   └── __tests__/orderService.test.ts (8 Tests)
├── modules/payments/
│   ├── paymentService.ts             # Stripe-Wrapper (PaymentIntents, Webhooks, Idempotency)
│   └── __tests__/paymentService.test.ts (6 Tests)
├── routes/
│   ├── cart.ts                       # /cart (GET, POST items, PATCH :itemId, DELETE :itemId, POST /checkout)
│   ├── order.ts                      # /orders (GET, GET :id, PATCH :id/status)
│   └── stripeWebhook.ts              # /webhooks/stripe (POST, signature-verification, idempotency)
└── db/schema.ts                      # carts, cart_items, orders, order_items, payments

apps/webapp/src/
├── pages/cart/CartPage.tsx           # Cart-Items + Group-Info + Summary
├── pages/checkout/CheckoutPage.tsx   # Multi-Step (Address → Payment → Confirm)
├── pages/orders/OrderConfirmationPage.tsx
├── pages/orders/OrdersListPage.tsx   # Order-History mit Tabs (PENDING/CONFIRMED/etc.)
├── pages/orders/OrderDetailPage.tsx
├── components/cart/
│   ├── CartItemRow.tsx
│   └── GroupGroupCard.tsx
├── components/checkout/
│   ├── BillingAddressForm.tsx
│   ├── PickupSlotSelector.tsx
│   └── StripePaymentForm.tsx
└── lib/
    ├── cart.ts                       # useCart (TanStack-Query, Server-Source-of-Truth)
    └── stripe.ts                     # loadStripe helper
```

**Wichtige Entscheidungen:**
- **DB-persistenter Cart** (nicht localStorage): Multi-Device-Support, Server-Source-of-Truth
- **Single-Producer pro Cart:** Vereinfachung ggü. 1.0 (kein Multi-Producer-Cart, kein Multi-Order-Split)
  - Rationale: 90% der MVP-Orders sind Single-Producer (1 Cart = 1 Order)
  - Multi-Producer-Cart kommt in Welle 6 wenn Daten zeigen dass Bedarf da ist
- **Stripe PaymentIntents** (nicht Checkout-Sessions): Volle UI-Kontrolle, eigenes PaymentElement
- **Webhook-Idempotency:** Welle 2 Plan 10 (DB-Tabelle `stripe_webhook_events` mit unique event-id)

## Task 1: Cart-Schema (Migration 0011) (TDD: 0 Tests — nur Migration)

**Files:**
- Create: `apps/server/migrations/0011_cart_orders_payments.sql`

**Migration:**
```sql
-- Carts
CREATE TABLE wirtschaft2.carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES wirtschaft2.users(id) ON DELETE CASCADE,
  group_id UUID NOT NULL REFERENCES wirtschaft2.groups(id) ON DELETE CASCADE, -- Single-Producer pro Cart
  pickup_location_id UUID REFERENCES wirtschaft2.pickup_locations(id) ON DELETE SET NULL, -- falls schon vorhanden
  pickup_slot_id UUID REFERENCES wirtschaft2.pickup_slots(id) ON DELETE SET NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE | CONVERTED | ABANDONED
  converted_to_order_id UUID, -- nach Checkout
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_cart_status CHECK (status IN ('ACTIVE', 'CONVERTED', 'ABANDONED'))
);

CREATE UNIQUE INDEX idx_carts_user_active ON wirtschaft2.carts(user_id) WHERE status = 'ACTIVE';
CREATE INDEX idx_carts_group_id ON wirtschaft2.carts(group_id);

-- Cart-Items
CREATE TABLE wirtschaft2.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES wirtschaft2.carts(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES wirtschaft2.products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_cents INTEGER NOT NULL, -- Snapshot zum Zeitpunkt des Add
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_cart_items_cart_product ON wirtschaft2.cart_items(cart_id, product_id);

-- Orders
CREATE TABLE wirtschaft2.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consumer_id UUID NOT NULL REFERENCES wirtschaft2.users(id) ON DELETE RESTRICT,
  group_id UUID NOT NULL REFERENCES wirtschaft2.groups(id) ON DELETE RESTRICT,
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  total_cents INTEGER NOT NULL,
  platform_fee_cents INTEGER NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'EUR',
  stripe_payment_intent_id TEXT UNIQUE,
  billing_address JSONB NOT NULL,
  pickup_location_id UUID REFERENCES wirtschaft2.pickup_locations(id),
  pickup_slot_id UUID REFERENCES wirtschaft2.pickup_slots(id),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  confirmed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  CONSTRAINT chk_order_status CHECK (status IN ('PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELED', 'REFUNDED'))
);

CREATE INDEX idx_orders_consumer_id ON wirtschaft2.orders(consumer_id);
CREATE INDEX idx_orders_group_id ON wirtschaft2.orders(group_id);
CREATE INDEX idx_orders_status ON wirtschaft2.orders(status);
CREATE INDEX idx_orders_stripe_pi_id ON wirtschaft2.orders(stripe_payment_intent_id);

-- Order-Items (Snapshot)
CREATE TABLE wirtschaft2.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES wirtschaft2.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES wirtschaft2.products(id) ON DELETE RESTRICT,
  product_name TEXT NOT NULL, -- Snapshot
  quantity INTEGER NOT NULL,
  unit_price_cents INTEGER NOT NULL, -- Snapshot
  total_cents INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_order_items_order_id ON wirtschaft2.order_items(order_id);

-- Payments
CREATE TABLE wirtschaft2.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES wirtschaft2.orders(id) ON DELETE CASCADE,
  stripe_payment_intent_id TEXT NOT NULL UNIQUE,
  amount_cents INTEGER NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'EUR',
  status VARCHAR(32) NOT NULL, -- PENDING | SUCCEEDED | FAILED | REFUNDED
  stripe_charge_id TEXT,
  failure_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_order_id ON wirtschaft2.payments(order_id);
```

## Task 2: cartService (Backend) (TDD: 8 Tests)

**Files:**
- Create: `apps/server/src/modules/cart/cartService.ts`
- Create: `apps/server/src/modules/cart/__tests__/cartService.test.ts`

**cartService.ts (Soll):**
```typescript
import { db } from '@/db';
import { carts, cartItems, products, groups, userGroups } from '@/db/schema';
import { eq, and, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { NotFoundError, ForbiddenError, BadRequestError } from '@/lib/error';

const addItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().positive(),
});

export async function getOrCreateActiveCart(userId: string) {
  // 1. Try existing active cart
  const existing = await db.select().from(carts)
    .where(and(eq(carts.userId, userId), eq(carts.status, 'ACTIVE')))
    .limit(1);
  if (existing[0]) return existing[0];

  // 2. No active cart → return null (cart wird beim ersten addItem erstellt)
  return null;
}

export async function addItemToCart(userId: string, input: z.infer<typeof addItemSchema>) {
  // 1. Verify product exists + is available
  const product = await db.select().from(products)
    .where(and(eq(products.id, input.productId), isNull(products.deletedAt)))
    .limit(1);
  if (!product[0]) throw new NotFoundError('Product not found');
  if (!product[0].isAvailable) throw new BadRequestError('Product not available');
  if (product[0].stock < input.quantity) throw new BadRequestError('Insufficient stock');

  // 2. Get or create active cart (with group from product)
  let cart = await getOrCreateActiveCart(userId);
  if (!cart) {
    const [created] = await db.insert(carts)
      .values({ userId, groupId: product[0].groupId, status: 'ACTIVE' })
      .returning();
    cart = created;
  } else if (cart.groupId !== product[0].groupId) {
    throw new BadRequestError('Cart is for a different group. Clear cart first.');
  }

  // 3. Add or update item
  const existing = await db.select().from(cartItems)
    .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.productId, input.productId)))
    .limit(1);

  if (existing[0]) {
    const [updated] = await db.update(cartItems)
      .set({ quantity: existing[0].quantity + input.quantity, updatedAt: new Date() })
      .where(eq(cartItems.id, existing[0].id))
      .returning();
    return updated;
  }

  const [created] = await db.insert(cartItems)
    .values({
      cartId: cart.id,
      productId: input.productId,
      quantity: input.quantity,
      unitPriceCents: product[0].priceCents,
    })
    .returning();
  return created;
}

export async function updateCartItem(userId: string, itemId: string, quantity: number) {
  // Verify ownership
  const item = await db.select({
    cart: carts,
    cartItem: cartItems,
  })
    .from(cartItems)
    .innerJoin(carts, eq(carts.id, cartItems.cartId))
    .where(eq(cartItems.id, itemId))
    .limit(1);

  if (!item[0]) throw new NotFoundError('Cart item not found');
  if (item[0].cart.userId !== userId) throw new ForbiddenError('Not your cart');
  if (item[0].cart.status !== 'ACTIVE') throw new BadRequestError('Cart not active');

  if (quantity === 0) {
    await db.delete(cartItems).where(eq(cartItems.id, itemId));
    return null;
  }

  // Verify stock
  const product = await db.select().from(products).where(eq(products.id, item[0].cartItem.productId)).limit(1);
  if (product[0].stock < quantity) throw new BadRequestError('Insufficient stock');

  const [updated] = await db.update(cartItems)
    .set({ quantity, updatedAt: new Date() })
    .where(eq(cartItems.id, itemId))
    .returning();
  return updated;
}

export async function removeCartItem(userId: string, itemId: string) {
  return updateCartItem(userId, itemId, 0);
}

export async function clearCart(userId: string) {
  const cart = await getOrCreateActiveCart(userId);
  if (!cart) return;
  await db.delete(cartItems).where(eq(cartItems.cartId, cart.id));
  await db.update(carts).set({ status: 'ABANDONED', updatedAt: new Date() }).where(eq(carts.id, cart.id));
}
```

**TDD Tests (8):**
- addItemToCart: leerer cart → cart wird erstellt mit groupId
- addItemToCart: product aus anderer group als cart → 400
- addItemToCart: stock < quantity → 400
- addItemToCart: existing item → quantity wird inkrementiert
- updateCartItem: user != owner → 403
- updateCartItem: quantity=0 → item wird gelöscht
- clearCart: cart status → ABANDONED, items gelöscht
- getOrCreateActiveCart: bestehender active cart → returns ohne neuen zu erstellen

## Task 3: Cart-API-Routes (TDD: 5 Tests)

**Files:**
- Create: `apps/server/src/routes/cart.ts`
- Modify: `apps/server/src/app.ts` (mount /cart)

**cart.ts (Soll):**
```typescript
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '@/middleware/auth';
import { addItemToCart, getOrCreateActiveCart, updateCartItem, removeCartItem, clearCart } from '@/modules/cart/cartService';

export const cartRouter = Router();
cartRouter.use(requireAuth);

const addItemBody = z.object({ productId: z.string().uuid(), quantity: z.number().int().positive() });
const updateItemBody = z.object({ quantity: z.number().int().min(0) });

cartRouter.get('/cart', async (req, res) => {
  const cart = await getOrCreateActiveCart(req.user.id);
  if (!cart) return res.json({ cart: null, items: [], totalCents: 0 });

  const items = await db.select({
    id: cartItems.id,
    productId: cartItems.productId,
    productName: products.name,
    quantity: cartItems.quantity,
    unitPriceCents: cartItems.unitPriceCents,
  })
    .from(cartItems)
    .innerJoin(products, eq(products.id, cartItems.productId))
    .where(eq(cartItems.cartId, cart.id));

  const totalCents = items.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0);
  res.json({ cart, items, totalCents });
});

cartRouter.post('/cart/items', async (req, res) => {
  const input = addItemBody.parse(req.body);
  const item = await addItemToCart(req.user.id, input);
  res.status(201).json(item);
});

cartRouter.patch('/cart/items/:itemId', async (req, res) => {
  const { quantity } = updateItemBody.parse(req.body);
  const item = await updateCartItem(req.user.id, req.params.itemId, quantity);
  res.json(item);
});

cartRouter.delete('/cart/items/:itemId', async (req, res) => {
  await removeCartItem(req.user.id, req.params.itemId);
  res.status(204).end();
});

cartRouter.delete('/cart', async (req, res) => {
  await clearCart(req.user.id);
  res.status(204).end();
});
```

**TDD Tests (5):**
- GET /cart ohne auth → 401
- GET /cart: 0 items → returns { cart: null, items: [], totalCents: 0 }
- GET /cart: 2 items → returns korrekt mit totalCents
- POST /cart/items: 201 + item
- DELETE /cart/items/:id: 204

## Task 4: Stripe-Integration (Server) (TDD: 6 Tests)

**Files:**
- Create: `apps/server/src/modules/payments/paymentService.ts`
- Create: `apps/server/src/modules/payments/__tests__/paymentService.test.ts` (mit stripe-mock)
- Modify: `apps/server/package.json` (stripe@^17)

**paymentService.ts (Soll):**
```typescript
import Stripe from 'stripe';
import { env } from '@/lib/env';

const stripe = new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: '2024-11-20.acacia' });

export interface CreatePaymentIntentInput {
  amountCents: number;
  currency?: string;
  metadata: Record<string, string>; // { orderId, userId, groupId }
}

export async function createPaymentIntent(input: CreatePaymentIntentInput): Promise<Stripe.PaymentIntent> {
  return stripe.paymentIntents.create({
    amount: input.amountCents,
    currency: input.currency ?? 'eur',
    metadata: input.metadata,
    automatic_payment_methods: { enabled: true },
  });
}

export async function retrievePaymentIntent(id: string) {
  return stripe.paymentIntents.retrieve(id);
}

/** Webhook-Signature-Verify (nutzt stripe.webhooks.constructEvent) */
export function verifyWebhook(rawBody: string, signature: string): Stripe.Event {
  return stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
}
```

**TDD Tests (6, mit stripe-mock):**
- createPaymentIntent: 1000 cents, EUR, metadata → returns PI mit id
- createPaymentIntent: amount 0 → throws Stripe-Error
- retrievePaymentIntent: existing PI → returns full PI
- verifyWebhook: valid signature → returns parsed event
- verifyWebhook: invalid signature → throws Stripe-Error
- verifyWebhook: malformed body → throws Stripe-Error

## Task 5: orderService + State-Machine (TDD: 8 Tests)

**Files:**
- Create: `apps/server/src/modules/orders/orderService.ts`
- Create: `apps/server/src/modules/orders/orderStateMachine.ts`
- Create: `apps/server/src/modules/orders/__tests__/orderService.test.ts` (8 Tests)

**orderStateMachine.ts (Soll):**
```typescript
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELED' | 'REFUNDED';
export type OrderEvent = 'CONFIRM' | 'START_PREPARING' | 'MARK_READY' | 'COMPLETE' | 'CANCEL' | 'REFUND';

const transitions: Record<OrderStatus, Partial<Record<OrderEvent, OrderStatus>>> = {
  PENDING: { CONFIRM: 'CONFIRMED', CANCEL: 'CANCELED' },
  CONFIRMED: { START_PREPARING: 'PREPARING', CANCEL: 'CANCELED', REFUND: 'REFUNDED' },
  PREPARING: { MARK_READY: 'READY', CANCEL: 'CANCELED' },
  READY: { COMPLETE: 'COMPLETED' },
  COMPLETED: { REFUND: 'REFUNDED' },
  CANCELED: {},
  REFUNDED: {},
};

export function canTransition(from: OrderStatus, event: OrderEvent): boolean {
  return !!transitions[from]?.[event];
}

export function applyTransition(from: OrderStatus, event: OrderEvent): OrderStatus {
  const to = transitions[from]?.[event];
  if (!to) throw new Error(`Invalid transition: ${from} + ${event}`);
  return to;
}
```

**orderService.ts (Soll):**
```typescript
import { db } from '@/db';
import { orders, orderItems, carts, cartItems, products } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';
import { NotFoundError, BadRequestError } from '@/lib/error';
import { createPaymentIntent } from '@/modules/payments/paymentService';
import { applyTransition, type OrderEvent, type OrderStatus } from './orderStateMachine';
import { sendPushToUser } from '@/modules/notifications/pushService';

const PLATFORM_FEE_PERCENT = 5; // 5%

const createOrderSchema = z.object({
  billingAddress: z.object({
    name: z.string(),
    street: z.string(),
    city: z.string(),
    zip: z.string(),
    country: z.string().default('DE'),
  }),
  pickupLocationId: z.string().uuid().optional(),
  pickupSlotId: z.string().uuid().optional(),
  notes: z.string().max(500).optional(),
});

export async function createOrder(userId: string, input: z.infer<typeof createOrderSchema>) {
  // 1. Load active cart with items
  const cart = await db.select().from(carts)
    .where(and(eq(carts.userId, userId), eq(carts.status, 'ACTIVE')))
    .limit(1);
  if (!cart[0]) throw new BadRequestError('No active cart');

  const items = await db.select({
    productId: cartItems.productId,
    productName: products.name,
    quantity: cartItems.quantity,
    unitPriceCents: cartItems.unitPriceCents,
  })
    .from(cartItems)
    .innerJoin(products, eq(products.id, cartItems.productId))
    .where(eq(cartItems.cartId, cart[0].id));

  if (items.length === 0) throw new BadRequestError('Cart is empty');

  // 2. Calculate total
  const subtotalCents = items.reduce((s, i) => s + i.unitPriceCents * i.quantity, 0);
  const platformFeeCents = Math.round(subtotalCents * (PLATFORM_FEE_PERCENT / 100));
  const totalCents = subtotalCents + platformFeeCents;

  // 3. Create Stripe PaymentIntent
  const pi = await createPaymentIntent({
    amountCents: totalCents,
    metadata: {
      userId,
      groupId: cart[0].groupId,
      cartId: cart[0].id,
    },
  });

  // 4. Create Order (PENDING) with PI-ID
  const [order] = await db.insert(orders)
    .values({
      consumerId: userId,
      groupId: cart[0].groupId,
      status: 'PENDING',
      totalCents,
      platformFeeCents,
      stripePaymentIntentId: pi.id,
      billingAddress: input.billingAddress,
      pickupLocationId: input.pickupLocationId,
      pickupSlotId: input.pickupSlotId,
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
    .where(eq(carts.id, cart[0].id));

  return { order, paymentIntentClientSecret: pi.client_secret };
}

export async function applyOrderEvent(userId: string, orderId: string, event: OrderEvent) {
  // 1. Load order
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) throw new NotFoundError('Order not found');

  // 2. Verify authorization (consumer or producer of group, or admin)
  // ... siehe Code

  // 3. Apply state machine
  const newStatus = applyTransition(order.status as OrderStatus, event);

  // 4. Update order
  const [updated] = await db.update(orders)
    .set({ status: newStatus, updatedAt: new Date() })
    .where(eq(orders.id, orderId))
    .returning();

  // 5. Send push-notification (Welle 4 Plan 05)
  await sendPushToUser(order.consumerId, {
    title: 'Bestellung-Update',
    body: `Status: ${newStatus}`,
    data: { url: `/orders/${order.id}`, orderId: order.id, type: 'order.status_changed' },
  });

  return updated;
}
```

**TDD Tests (8):**
- createOrder: empty cart → 400
- createOrder: 2 items → Order erstellt mit korrekt totalCents + platformFeeCents (5%)
- createOrder: stripePaymentIntentId gesetzt
- createOrder: cart status → CONVERTED
- applyOrderEvent: PENDING + CONFIRM → CONFIRMED
- applyOrderEvent: PENDING + COMPLETE → throws (invalid transition)
- applyOrderEvent: unauthorized user → 403
- applyOrderEvent: sendet push-notification

## Task 6: Order-API-Routes (TDD: 4 Tests)

**Files:**
- Create: `apps/server/src/routes/order.ts`

**order.ts (Soll):**
```typescript
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '@/middleware/auth';
import { createOrder, applyOrderEvent, getOrderById, listOrdersForUser } from '@/modules/orders/orderService';
import { NotFoundError } from '@/lib/error';

export const orderRouter = Router();
orderRouter.use(requireAuth);

const createOrderBody = z.object({
  billingAddress: z.object({ /* ... */ }),
  pickupLocationId: z.string().uuid().optional(),
  pickupSlotId: z.string().uuid().optional(),
  notes: z.string().max(500).optional(),
});

orderRouter.post('/orders/checkout', async (req, res) => {
  const input = createOrderBody.parse(req.body);
  const result = await createOrder(req.user.id, input);
  res.status(201).json(result);
});

orderRouter.get('/orders', async (req, res) => {
  const status = req.query.status as string | undefined;
  const orders = await listOrdersForUser(req.user.id, status);
  res.json({ orders });
});

orderRouter.get('/orders/:id', async (req, res) => {
  const order = await getOrderById(req.user.id, req.params.id);
  if (!order) throw new NotFoundError('Order not found');
  res.json(order);
});

orderRouter.patch('/orders/:id/status', async (req, res) => {
  const { event } = z.object({ event: z.enum(['CONFIRM', 'START_PREPARING', 'MARK_READY', 'COMPLETE', 'CANCEL', 'REFUND']) }).parse(req.body);
  const updated = await applyOrderEvent(req.user.id, req.params.id, event);
  res.json(updated);
});
```

**TDD Tests (4):**
- POST /orders/checkout: 201 + order + clientSecret
- GET /orders: returns user's orders (consumer)
- GET /orders/:id: IDOR-safe (404 statt 403)
- PATCH /orders/:id/status: state machine enforced

## Task 7: Stripe-Webhook (TDD: 5 Tests)

**Files:**
- Create: `apps/server/src/routes/stripeWebhook.ts`
- Modify: `apps/server/src/app.ts` (mount /webhooks/stripe — RAW body, no JSON-parse)

**stripeWebhook.ts (Soll):**
```typescript
import { Router, raw } from 'express';
import { verifyWebhook } from '@/modules/payments/paymentService';
import { db } from '@/db';
import { orders, payments, stripeWebhookEvents } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { logger } from '@/lib/logger';

export const stripeWebhookRouter = Router();
stripeWebhookRouter.post('/webhooks/stripe', raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature']!;
  let event;
  try {
    event = verifyWebhook(req.body.toString(), sig);
  } catch (err: any) {
    logger.warn({ err: err.message }, 'Stripe webhook signature invalid');
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Idempotency-Check (Welle 2 Plan 10)
  const existing = await db.select().from(stripeWebhookEvents).where(eq(stripeWebhookEvents.eventId, event.id)).limit(1);
  if (existing[0]) {
    logger.info({ eventId: event.id }, 'Stripe webhook already processed');
    return res.json({ received: true, idempotent: true });
  }

  // Record event
  await db.insert(stripeWebhookEvents).values({
    eventId: event.id,
    type: event.type,
    payload: event,
  });

  // Handle events
  switch (event.type) {
    case 'payment_intent.succeeded': {
      const pi = event.data.object as any;
      const [order] = await db.select().from(orders).where(eq(orders.stripePaymentIntentId, pi.id)).limit(1);
      if (!order) {
        logger.warn({ piId: pi.id }, 'Order not found for succeeded payment');
        return res.json({ received: true });
      }
      await db.update(orders)
        .set({ status: 'CONFIRMED', confirmedAt: new Date(), updatedAt: new Date() })
        .where(eq(orders.id, order.id));
      await db.insert(payments).values({
        orderId: order.id,
        stripePaymentIntentId: pi.id,
        amountCents: pi.amount,
        currency: pi.currency.toUpperCase(),
        status: 'SUCCEEDED',
        stripeChargeId: pi.latest_charge,
      });
      break;
    }
    case 'payment_intent.payment_failed': {
      const pi = event.data.object as any;
      const [order] = await db.select().from(orders).where(eq(orders.stripePaymentIntentId, pi.id)).limit(1);
      if (order) {
        await db.insert(payments).values({
          orderId: order.id,
          stripePaymentIntentId: pi.id,
          amountCents: pi.amount,
          currency: pi.currency.toUpperCase(),
          status: 'FAILED',
          failureMessage: pi.last_payment_error?.message,
        });
        // Order bleibt in PENDING (User kann retry)
      }
      break;
    }
    case 'charge.refunded': {
      const charge = event.data.object as any;
      const piId = charge.payment_intent;
      const [order] = await db.select().from(orders).where(eq(orders.stripePaymentIntentId, piId)).limit(1);
      if (order) {
        await db.update(orders).set({ status: 'REFUNDED', updatedAt: new Date() }).where(eq(orders.id, order.id));
      }
      break;
    }
  }

  res.json({ received: true });
});
```

**TDD Tests (5):**
- POST /webhooks/stripe mit invalid signature → 400
- POST /webhooks/stripe mit valid event → 200 + DB-Update
- POST /webhooks/stripe mit duplicate event.id → 200 + idempotent
- payment_intent.succeeded → Order CONFIRMED + Payment SUCCEEDED
- payment_intent.payment_failed → Payment FAILED recorded, Order bleibt PENDING

## Task 8: Webapp CartPage + CheckoutPage (TDD: 6 Tests)

**Files:**
- Create: `apps/webapp/src/pages/cart/CartPage.tsx`
- Create: `apps/webapp/src/pages/checkout/CheckoutPage.tsx`
- Create: `apps/webapp/src/lib/cart.ts` (useCart-Hook mit TanStack-Query)

**useCart (Soll):**
```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api';

export function useCart() {
  return useQuery({
    queryKey: ['cart'],
    queryFn: () => apiGet<{ cart: Cart | null; items: CartItem[]; totalCents: number }>('/cart'),
  });
}

export function useAddToCart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { productId: string; quantity: number }) => apiPost('/cart/items', input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cart'] }),
  });
}

export function useUpdateCartItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { itemId: string; quantity: number }) => apiPatch(`/cart/items/${input.itemId}`, { quantity: input.quantity }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cart'] }),
  });
}

export function useRemoveCartItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => apiDelete(`/cart/items/${itemId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cart'] }),
  });
}

export function useCheckout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CheckoutInput) => apiPost<{ order: Order; paymentIntentClientSecret: string }>('/orders/checkout', input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cart'] });
      qc.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}
```

**CartPage.tsx (Soll):**
- Empty-State ("Dein Warenkorb ist leer", Button "Jetzt entdecken")
- Item-List mit Quantity-Buttons (+ / -), Remove-Button
- Summary (Subtotal, Platform-Fee 5%, Total)
- Checkout-Button → navigiert zu /checkout

**CheckoutPage.tsx (Soll):**
- Step 1: BillingAddressForm (Name, Street, City, Zip)
- Step 2: PickupSlotSelector (für Gruppen mit Pickup-Locations)
- Step 3: Stripe-PaymentElement (mit `clientSecret` aus /orders/checkout)
- Step 4: Confirmation → navigiert zu /orders/:id

**StripePaymentForm.tsx (Soll):**
```typescript
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { Button } from '@/components/ui/button';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY!);

export function StripePaymentForm({ clientSecret, amountCents, onSuccess, onBack }: { clientSecret: string; amountCents: number; onSuccess: () => void; onBack: () => void }) {
  return (
    <Elements stripe={stripePromise} options={{ clientSecret, appearance: { theme: 'stripe' } }}>
      <InnerForm amountCents={amountCents} onSuccess={onSuccess} onBack={onBack} />
    </Elements>
  );
}

function InnerForm({ amountCents, onSuccess, onBack }: any) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setProcessing(true);
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
    });
    if (error) {
      setError(error.message ?? 'Zahlung fehlgeschlagen');
      setProcessing(false);
      return;
    }
    if (paymentIntent?.status === 'succeeded') onSuccess();
  };

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      {error && <p className="text-destructive text-sm mt-2">{error}</p>}
      <div className="flex gap-2 mt-4">
        <Button type="button" variant="outline" onClick={onBack} disabled={processing}>Zurück</Button>
        <Button type="submit" disabled={!stripe || processing}>
          {(amountCents / 100).toFixed(2)} € zahlen
        </Button>
      </div>
    </form>
  );
}
```

**TDD Tests (6):**
- CartPage: empty cart → shows empty-state
- CartPage: 2 items → shows items + total
- useAddToCart: invalidates cart-query on success
- useCheckout: calls /orders/checkout, invalidates cart+orders
- StripePaymentForm: mit mock stripe-js → rendert PaymentElement
- CheckoutPage: full flow (address → payment → success)

## Task 9: Order-Confirmation + Order-History (TDD: 4 Tests)

**Files:**
- Create: `apps/webapp/src/pages/orders/OrderConfirmationPage.tsx`
- Create: `apps/webapp/src/pages/orders/OrdersListPage.tsx`
- Create: `apps/webapp/src/pages/orders/OrderDetailPage.tsx`

**OrderConfirmationPage:**
- "Vielen Dank für deine Bestellung!" + Order-ID
- Group-Info + Items
- "Was passiert als nächstes?" (Push-Benachrichtigung bei Status-Update)
- Link zu /orders/:id

**OrdersListPage:**
- Tabs: Alle | PENDING | CONFIRMED | PREPARING | READY | COMPLETED
- OrderCard (id, Group-Name, Status-Badge, Total, Date)
- Click → /orders/:id

**OrderDetailPage:**
- Order-Header (id, Status-Badge, Date)
- OrderTimeline (Status-History mit Date-Time)
- Items-List (Snapshot)
- Billing-Address
- Cancel-Button (nur bei PENDING/CONFIRMED)
- Stripe-Reciept-URL (falls vorhanden)

**TDD Tests (4):**
- OrderConfirmationPage: shows order + items
- OrdersListPage: tabs filter correctly
- OrderDetailPage: shows full order details
- OrderDetailPage: cancel-button disabled for COMPLETED orders

## Definition of Done

- [ ] Migration 0011 (carts, cart_items, orders, order_items, payments) ausgeführt
- [ ] cartService mit DB-persistent Cart + IDOR-Safety + 8 Tests
- [ ] Cart-API-Routes + 5 Tests
- [ ] Stripe-Integration (PaymentIntents) + 6 Tests
- [ ] orderService + State-Machine + 8 Tests
- [ ] Order-API-Routes + 4 Tests
- [ ] Stripe-Webhook mit Idempotency + 5 Tests
- [ ] CartPage + CheckoutPage + StripePaymentForm + 6 Tests
- [ ] OrderConfirmationPage + OrdersListPage + OrderDetailPage + 4 Tests
- [ ] Push-Notification-Integration (Order-Status-Update, siehe Welle 4 Plan 05)
- [ ] i18n-Keys für cart, checkout, orders (de + en)
- [ ] Tests: ≥ 80% Coverage für cart/order/payment
- [ ] All Quality-Gates: typecheck + lint + test + build PASSED
- [ ] E2E-Manual-Test: Empty-Cart → Add-Item → Checkout → Stripe-Test-Card (4242 4242 4242 4242) → Webhook-Update → CONFIRMED

## Backlog-Reference

`docs/superpowers/issues/backlog-addendum.md`:
- #5.1 Orders-Schema ✅ (Migration 0011)
- #5.2 Cart-Endpoints ✅ (5 Tests)
- #5.3 Stripe-Checkout-Session-Endpoint ✅ (PaymentIntents, nicht Sessions)
- #5.4 Cart-Page + Cart-Drawer ✅
- #5.5 Checkout-Flow (Stripe-Redirect) ✅
- #5.6 Order-Confirmation-Page ✅
- #5.7 Order-History in Profile ✅

## Stripe-Konfiguration (Production)

- **STRIPE_SECRET_KEY:** Live-Key von Stripe-Dashboard → Railway Env-Vars
- **STRIPE_WEBHOOK_SECRET:** Webhook-Signing-Secret (whsec_...) → Railway Env-Vars
- **VITE_STRIPE_PUBLISHABLE_KEY:** Public-Key (pk_live_...) → Vercel Env-Vars
- **Webhook-URL:** `https://api.wirtschaft.de/webhooks/stripe` → in Stripe-Dashboard registrieren
- **Webhook-Events:** `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`

## Out-of-Scope (für später)

- **Multi-Producer-Cart:** Welle 6 (wenn Daten Bedarf zeigen)
- **Subscription-Orders (wöchentliche Lieferung):** Welle 7
- **Stripe-Connect (Direkt-Auszahlung an Producer):** Welle 7
- **Returns/Refunds-Portal:** Welle 8
- **Invoice-Generation (PDF):** Welle 8
