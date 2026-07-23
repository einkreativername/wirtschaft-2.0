# Welle 2 Plan 05: Modul order (Cart + Orders + Stripe + Payouts)

> **Status:** Draft | **Repo:** wirtschaft-server | **Aufwand:** 4 Tage
> **Spec:** `docs/superpowers/specs/welle-2/README.md` (Modul 5)

## Goal

Vollständiges `order`-Modul: Order-State-Machine, Multi-Producer-Stripe-Split, Payouts.

## Architecture

```
src/modules/order/
├── orderService.ts
├── orderStateMachine.ts (pure-function)
├── paymentService.ts
├── payoutService.ts
├── errors.ts
└── __tests__/
```

## Task 1: Schema + Migrationen

**Files:**
- Create: `src/db/schema-order.ts`
- Create: `migrations/0014_orders.sql` (mit parent_order_id self-ref)
- Create: `migrations/0015_order_items.sql`
- Create: `migrations/0016_payouts.sql`

**orders-Schema-Highlights:**
```typescript
export const orders = pgTable('orders', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  status: orderStatusEnum('status').notNull().default('PENDING'),
  totalAmount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  pickupLocationId: bigint('pickup_location_id', { mode: 'number' }).references(() => pickupLocations.id),
  pickupSlotId: bigint('pickup_slot_id', { mode: 'number' }).references(() => pickupSlots.id),
  // Multi-Producer (self-ref)
  parentOrderId: bigint('parent_order_id', { mode: 'number' }),
  // Stripe
  stripePaymentIntentId: text('stripe_payment_intent_id').unique(),
  paymentStatus: paymentStatusEnum('payment_status').notNull().default('PENDING'),
  // ... 30+ Felder
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  userIdx: index('idx_orders_user_id').on(t.userId),
  statusIdx: index('idx_orders_status').on(t.status),
  parentIdx: index('idx_orders_parent_id').on(t.parentOrderId),
  stripeIdx: uniqueIndex('idx_orders_stripe_pi').on(t.stripePaymentIntentId),
}));
```

## Task 2: orderStateMachine (pure-function)

**Files:**
- Create: `src/modules/order/orderStateMachine.ts`
- Create: `src/modules/order/__tests__/orderStateMachine.test.ts`

**orderStateMachine.ts (Skizze — pure-function, gut testbar):**
```typescript
type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELED' | 'EXPIRED';
type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
type FulfillmentStatus = 'UNASSIGNED' | 'ASSIGNED' | 'IN_PROGRESS' | 'DELIVERED' | 'RETURNED';

interface TransitionInput {
  from: OrderStatus;
  event: 'CONFIRM' | 'START_PREPARING' | 'MARK_READY' | 'COMPLETE' | 'CANCEL' | 'EXPIRE';
  paymentStatus?: PaymentStatus;
}

const TRANSITIONS: Record<OrderStatus, Set<string>> = {
  PENDING: new Set(['CONFIRMED', 'CANCELED', 'EXPIRED']),
  CONFIRMED: new Set(['PREPARING', 'CANCELED']),
  PREPARING: new Set(['READY', 'CANCELED']),
  READY: new Set(['COMPLETED', 'CANCELED']),
  COMPLETED: new Set([]),
  CANCELED: new Set([]),
  EXPIRED: new Set([]),
};

export const orderStateMachine = {
  canTransition(from: OrderStatus, event: TransitionInput['event']): boolean {
    return TRANSITIONS[from]?.has(event) ?? false;
  },

  transition(input: TransitionInput): OrderStatus {
    if (!this.canTransition(input.from, input.event)) {
      throw new Error(`Invalid transition: ${input.from} → ${input.event}`);
    }
    const eventToStatus: Record<string, OrderStatus> = {
      CONFIRM: 'CONFIRMED',
      START_PREPARING: 'PREPARING',
      MARK_READY: 'READY',
      COMPLETE: 'COMPLETED',
      CANCEL: 'CANCELED',
      EXPIRE: 'EXPIRED',
    };
    return eventToStatus[input.event];
  },

  // Side-effects compute (pure)
  canCancel(status: OrderStatus, paymentStatus: PaymentStatus): { allowed: boolean; reason?: string } {
    if (status === 'COMPLETED' || status === 'CANCELED' || status === 'EXPIRED') {
      return { allowed: false, reason: 'Order is in terminal state' };
    }
    if (paymentStatus === 'PAID' && status !== 'PENDING') {
      return { allowed: true, reason: 'Order is paid — refund required' };
    }
    return { allowed: true };
  },
};
```

**Tests (pure-function, einfach):**
- canTransition: valid transitions allowed
- canTransition: invalid transitions blocked
- transition: throws on invalid
- canCancel: PENDING + UNPAID → allowed
- canCancel: PAID + CONFIRMED → allowed (refund)
- canCancel: COMPLETED → not allowed

## Task 3: orderService (Multi-Producer-Split + IDOR)

**Files:**
- Create: `src/modules/order/orderService.ts`
- Create: `src/modules/order/__tests__/orderService.test.ts`

**orderService.ts (Skizze):**
```typescript
export const orderService = {
  async createMultiProducer(userId: string, input: CreateOrderInput) {
    // 1. Validate all items (product exists, has stock)
    // 2. Group by producer
    // 3. Transaction:
    //    a. Create parentOrder
    //    b. For each producerGroup:
    //       - Create childOrder (parentOrderId-link)
    //       - For each item: create OrderItem + Stock-Ledger-Booking
    // 4. Return parentOrder + childOrders
  },

  async getById(id: bigint, userId: string) {
    // IDOR: nur eigene Orders sehen
    const [order] = await db.select().from(orders)
      .where(and(eq(orders.id, id), eq(orders.userId, userId))).limit(1);
    if (!order) throw new AppError(404, 'NOT_FOUND', 'Order not found');
    return order;
  },

  async getByIdForProducer(orderId: bigint, producerId: bigint) {
    // Producer-View: nur Orders, die Produkte von diesem Producer enthalten
    // IDOR via child-orders
  },

  async updateStatus(orderId: bigint, userId: string, event: TransitionEvent) {
    // 1. Load order
    // 2. Verify ownership
    // 3. State-Machine-Transition
    // 4. Persist new status
  },

  async cancel(orderId: bigint, userId: string, reason: string) {
    // 1. Load order
    // 2. Check canCancel
    // 3. If paid: enqueue refund
    // 4. Transition to CANCELED
  },
};
```

## Task 4: paymentService (Stripe-Split)

**Files:**
- Create: `src/modules/order/paymentService.ts`
- Create: `src/modules/order/__tests__/paymentService.test.ts`

**paymentService.ts (Skizze):**
```typescript
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-06-30.basil' });

export const paymentService = {
  async createPaymentIntent(userId: string, input: CreatePaymentInput) {
    // 1. Group by producer
    // 2. Calculate platform fee (e.g. 5%)
    // 3. Create Stripe PaymentIntent with metadata
    // 4. Return clientSecret
  },

  async handleWebhook(event: Stripe.Event) {
    // 1. Verify signature
    // 2. Switch on event.type:
    //    - payment_intent.succeeded → mark order PAID + enqueue notifications
    //    - payment_intent.payment_failed → mark order FAILED
    //    - charge.refunded → mark order REFUNDED
  },
};
```

**Tests:**
- createPaymentIntent: correct amount + currency
- handleWebhook: payment_intent.succeeded marks order PAID
- handleWebhook: idempotency (same event twice = same result)

## Task 5: payoutService (Producer-Auszahlung)

**Files:**
- Create: `src/modules/order/payoutService.ts`
- Create: `src/modules/order/__tests__/payoutService.test.ts`

**payoutService.ts (Skizze):**
```typescript
export const payoutService = {
  async calculatePending(producerId: bigint) {
    // Sum of all COMPLETED orders minus platform fee, not yet paid out
  },

  async processPayouts(producerId: bigint) {
    // 1. Find all pending payouts
    // 2. Stripe-Transfer to producer's connected account
    // 3. Mark as PROCESSED
  },
};
```

## Task 6: Routes

**Files:**
- Create: `src/routes/order.ts`
- Create: `src/routes/payments.ts` (Stripe Webhook)
- Tests

**routes/order.ts (Skizze):**
- POST /api/orders (auth+CONSUMER) — createMultiProducer
- GET /api/orders (auth+CONSUMER/PRODUCER) — list for current user
- GET /api/orders/:id (auth) — get by ID
- PATCH /api/orders/:id/status (auth+PRODUCER) — update status
- POST /api/orders/:id/cancel (auth+CONSUMER) — cancel

**routes/payments.ts (Skizze):**
- POST /api/payments/create-payment-intent (auth+CONSUMER)
- POST /api/payments/webhook (Stripe-Signature) — public, signature-verified

## Definition of Done

- [ ] 3 Migrationen (0014-0016)
- [ ] 4 Services (order, payment, payout, state-machine)
- [ ] State-Machine als pure-function (testbar ohne DB)
- [ ] Routes: ~7 Endpoints + 1 Webhook
- [ ] Tests: state-machine 100%, others ≥ 85%
- [ ] Stripe-Webhook-Signature-Verification
- [ ] Idempotency für Webhook (gleiches Event = gleiches Result)
- [ ] All Quality-Gates PASSED
