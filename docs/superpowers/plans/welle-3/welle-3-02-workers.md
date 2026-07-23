# Welle 3 Plan 02: 5 BullMQ-Worker (Notify, Stock, Slot, Payout, Cleanup)

> **Status:** Draft | **Repo:** wirtschaft-server | **Aufwand:** 3.5 Tage
> **Spec:** `docs/superpowers/specs/welle-3/README.md`

## Goal

5 Background-Worker registrieren, getestet, mit Graceful-Shutdown.

## Architecture

```
src/workers/
├── notify-dispatch.ts      # Email + In-App-Notification
├── stock-aggregator.ts     # Cron alle 5min, Offer-Stock rekonstruieren
├── slot-expiry.ts          # Cron alle 15min, abgelaufene Slots deaktivieren
├── payout-processor.ts     # Cron stündlich, Payouts verarbeiten
├── cleanup.ts              # Cron täglich, alte Daten löschen
└── __tests__/
```

## Task 1: notify-dispatch (BullMQ-Job-basiert)

**Files:**
- Create: `src/workers/notify-dispatch.ts`
- Create: `src/workers/__tests__/notify-dispatch.test.ts`

**notify-dispatch.ts (Skizze):**
```typescript
import { Job } from 'bullmq';
import { registerWorker } from '../lib/queues';
import { emailService } from '../modules/notifications/emailService';
import { inAppService } from '../modules/notifications/inAppService';
import { logger } from '../lib/logger';

export interface NotifyJob {
  userId: string;
  type: 'order_confirmed' | 'order_ready' | 'order_completed' | 'order_canceled' | 'pickup_reminder' | 'producer_verified' | 'system_announcement';
  data: any;
}

const TYPE_TO_TEMPLATE: Record<NotifyJob['type'], (data: any) => { title: string; message: string }> = {
  order_confirmed: (d) => ({ title: 'Bestellung bestätigt', message: `Deine Bestellung #${d.orderId} wurde bestätigt.` }),
  order_ready: (d) => ({ title: 'Bestellung abholbereit', message: `Deine Bestellung #${d.orderId} ist abholbereit.` }),
  order_completed: (d) => ({ title: 'Bestellung abgeschlossen', message: `Vielen Dank für deine Bestellung #${d.orderId}.` }),
  order_canceled: (d) => ({ title: 'Bestellung storniert', message: `Bestellung #${d.orderId} wurde storniert.` }),
  pickup_reminder: (d) => ({ title: 'Abholung morgen', message: `Vergiss nicht, deine Bestellung morgen abzuholen.` }),
  producer_verified: (d) => ({ title: 'Verifiziert!', message: 'Dein Produzenten-Account ist verifiziert.' }),
  system_announcement: (d) => ({ title: d.title, message: d.message }),
};

export const notifyDispatchWorker = registerWorker<NotifyJob>('notify-dispatch', async (job: Job<NotifyJob>) => {
  const { userId, type, data } = job.data;
  logger.info({ jobId: job.id, userId, type }, 'notify-dispatch running');

  // 1. Generate title + message
  const template = TYPE_TO_TEMPLATE[type](data);

  // 2. Create in-app notification
  await inAppService.create(userId, type, template.title, template.message, data);

  // 3. Send email (specific types)
  if (['order_confirmed', 'order_ready', 'producer_verified'].includes(type)) {
    await emailService.sendForType(userId, type, template, data);
  }

  return { processed: true };
});

// Register as repeatable (für Test-Trigger)
export function enqueueNotify(userId: string, type: NotifyJob['type'], data: any) {
  return getQueue('notify-dispatch').add('notify', { userId, type, data });
}
```

**Tests:**
- order_confirmed: in-app created + email sent
- order_ready: in-app + email
- system_announcement: in-app only (no email)
- Failed email: in-app still created (graceful)

## Task 2: stock-aggregator (Cron)

**Files:**
- Create: `src/workers/stock-aggregator.ts`
- Create: `src/workers/__tests__/stock-aggregator.test.ts`

**stock-aggregator.ts (Skizze):**
```typescript
export const stockAggregatorWorker = registerWorker('stock-aggregator', async (job) => {
  logger.info({ jobId: job.id }, 'stock-aggregator running');

  // Find all offers where stock might be inconsistent with ledger
  const offers = await db.select().from(offers);

  for (const offer of offers) {
    // Sum ledger entries
    const [{ sum }] = await db.select({ sum: sql<number>`coalesce(sum(${stockLedger.delta}), 0)::int` })
      .from(stockLedger)
      .where(eq(stockLedger.offerId, offer.id));

    if (sum !== offer.stock) {
      // CAS-Pattern: atomic UPDATE
      const [updated] = await db.update(offers)
        .set({ stock: sum, updatedAt: new Date() })
        .where(and(eq(offers.id, offer.id), eq(offers.stock, offer.stock))) // CAS
        .returning();

      if (updated) {
        logger.warn({ offerId: offer.id, oldStock: offer.stock, newStock: sum }, 'stock corrected');
        await publishEvent('stock:changed', { offerId: offer.id, newStock: sum, producerUserId: ... });
      }
    }
  }

  return { processed: offers.length };
});

// Register as cron (every 5 minutes)
import { registerRepeatable } from '../lib/queues';
registerRepeatable('stock-aggregator', { pattern: '*/5 * * * *' });
```

**Tests:**
- Cron registers correctly
- Offers with inconsistent stock get corrected
- CAS-Pattern: no race-condition
- Publishes event on correction

## Task 3: slot-expiry (Cron)

**Files:**
- Create: `src/workers/slot-expiry.ts`
- Create: `src/workers/__tests__/slot-expiry.test.ts`

**slot-expiry.ts (Skizze):**
```typescript
export const slotExpiryWorker = registerWorker('slot-expiry', async (job) => {
  // Deactivate slots where date < today
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expired = await db.update(pickupSlots)
    .set({ isActive: false, updatedAt: new Date() })
    .where(and(
      lt(pickupSlots.date, today),
      eq(pickupSlots.isActive, true)
    ))
    .returning();

  logger.info({ count: expired.length }, 'expired slots deactivated');
  return { processed: expired.length };
});

registerRepeatable('slot-expiry', { pattern: '*/15 * * * *' });
```

## Task 4: payout-processor (Cron)

**Files:**
- Create: `src/workers/payout-processor.ts`
- Create: `src/workers/__tests__/payout-processor.test.ts`

**payout-processor.ts (Skizze):**
```typescript
export const payoutProcessorWorker = registerWorker('payout-processor', async (job) => {
  // 1. Find all pending payouts
  const pending = await db.select().from(payouts).where(eq(payouts.status, 'PENDING'));

  for (const p of pending) {
    // 2. Process via Stripe
    const result = await stripeService.processPayout(p);
    if (result.success) {
      await db.update(payouts)
        .set({ status: 'COMPLETED', processedAt: new Date() })
        .where(eq(payouts.id, p.id));
    } else {
      await db.update(payouts)
        .set({ status: 'FAILED', failureReason: result.error })
        .where(eq(payouts.id, p.id));
    }
  }

  return { processed: pending.length };
});

registerRepeatable('payout-processor', { pattern: '0 * * * *' }); // every hour
```

## Task 5: cleanup (Cron)

**Files:**
- Create: `src/workers/cleanup.ts`
- Create: `src/workers/__tests__/cleanup.test.ts`

**cleanup.ts (Skizze):**
```typescript
export const cleanupWorker = registerWorker('cleanup', async (job) => {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  // 1. Delete expired refresh-tokens
  const expiredTokens = await db.delete(refreshTokens)
    .where(lt(refreshTokens.expiresAt, thirtyDaysAgo))
    .returning();

  // 2. Delete soft-deleted users older than 90 days
  const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const oldUsers = await db.delete(users)
    .where(and(isNotNull(users.deletedAt), lt(users.deletedAt, ninetyDaysAgo)))
    .returning();

  // 3. Mark expired Beta-Signups as 'EXPIRED'
  await db.update(betaSignups)
    .set({ status: 'EXPIRED' })
    .where(and(eq(betaSignups.status, 'PENDING'), lt(betaSignups.createdAt, thirtyDaysAgo)));

  return {
    tokensDeleted: expiredTokens.length,
    usersDeleted: oldUsers.length,
  };
});

registerRepeatable('cleanup', { pattern: '0 3 * * *' }); // daily at 3am
```

## Task 6: Worker-Bootstrap

**Modify:** `src/index.ts` (Worker-Bootstrap bereits in Welle 1, jetzt registrieren)

```typescript
// At startup, after queues.ts is imported:
import './workers/notify-dispatch'; // registers worker as side-effect
import './workers/stock-aggregator';
import './workers/slot-expiry';
import './workers/payout-processor';
import './workers/cleanup';
```

## Definition of Done

- [ ] 5 Worker implementiert + registriert
- [ ] Cron-Pattern korrekt (5min, 15min, hourly, daily)
- [ ] Tests: ≥ 80% Coverage pro Worker
- [ ] Graceful-Shutdown wartet auf laufende Jobs (max 30s)
- [ ] All Quality-Gates PASSED
