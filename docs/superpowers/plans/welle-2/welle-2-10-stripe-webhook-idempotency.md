# Welle 2 Plan 10: Stripe-Webhook-Idempotency + Retry-Strategie

> **Status:** NEU (2026-07-23) | **Repo:** wirtschaft-server | **Aufwand:** 0.5 Tage
> **Spec:** `docs/superpowers/specs/welle-2/README.md`
> **Muss-vor-Launch** (Top-5-Liste aus Spec-Pack-Audit)
> **Baut auf:** Welle 2 Plan 05 (order) — `paymentService` mit Stripe-Split ist da, fehlt Webhook-Idempotency + Retry

## Goal

Stripe-Webhook-Endpoint mit Idempotency (Stripe-Event-ID), Retry-Strategie bei Failures, geordnetem State-Update der Order. Kein doppelter Order-Status, kein verlorener Payment-Confirm.

## Architektur

```
packages/server/src/order/
├── stripeWebhook.ts              # Webhook-Handler (Express-Route)
├── webhookEvents.ts              # DB-Tabelle + Service (Idempotency-Layer)
└── paymentService.ts             # Existiert (Welle 2 Plan 05)
packages/server/src/db/schema/
└── webhookEvents.ts              # Drizzle-Schema
```

**Datenbank-Tabelle `webhook_events`:**
```typescript
// packages/server/src/db/schema/webhookEvents.ts
import { pgTable, uuid, varchar, timestamp, jsonb, integer } from 'drizzle-orm/pg-core';

export const webhookEvents = pgTable('webhook_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  source: varchar('source', { length: 32 }).notNull(), // 'stripe', 'mailgun', etc.
  externalEventId: varchar('external_event_id', { length: 255 }).notNull().unique(), // z.B. 'evt_1234'
  eventType: varchar('event_type', { length: 128 }).notNull(), // z.B. 'payment_intent.succeeded'
  status: varchar('status', { length: 32 }).notNull().default('received'), // received, processing, completed, failed
  payload: jsonb('payload').notNull(),
  attempts: integer('attempts').notNull().default(0),
  lastAttemptAt: timestamp('last_attempt_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  failureReason: varchar('failure_reason', { length: 1024 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
```

## Task 1: Drizzle-Schema `webhookEvents` + Migration

**Files:**
- Create: `packages/server/src/db/schema/webhookEvents.ts`
- Create: `packages/server/drizzle/2026_07_23_webhook_events.sql` (Migration)

**Migration (manuell oder via drizzle-kit):**
```sql
CREATE TABLE webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source VARCHAR(32) NOT NULL,
  external_event_id VARCHAR(255) NOT NULL UNIQUE,
  event_type VARCHAR(128) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'received',
  payload JSONB NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_attempt_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  failure_reason VARCHAR(1024),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_webhook_events_status ON webhook_events(status) WHERE status != 'completed';
CREATE INDEX idx_webhook_events_source_event_id ON webhook_events(source, external_event_id);
```

**Tests:**
- Schema-Validierung (drizzle-zod)
- Unique-Constraint auf `external_event_id` (zweiter Insert mit gleicher ID → 23505 Error)

## Task 2: Idempotency-Service `webhookEvents`

**Files:**
- Create: `packages/server/src/order/webhookEvents.ts`

**webhookEvents.ts (Skizze):**
```typescript
import { db } from '@/db';
import { webhookEvents } from '@/db/schema/webhookEvents';
import { eq } from 'drizzle-orm';

interface RecordEventInput {
  source: 'stripe' | 'mailgun' | 'twilio';
  externalEventId: string;
  eventType: string;
  payload: any;
}

export async function recordWebhookEvent(input: RecordEventInput): Promise<{
  isNew: boolean;
  existing?: typeof webhookEvents.$inferSelect;
}> {
  try {
    const [event] = await db.insert(webhookEvents).values({
      source: input.source,
      externalEventId: input.externalEventId,
      eventType: input.eventType,
      payload: input.payload,
      status: 'received',
      attempts: 0,
    }).returning();

    return { isNew: true };
  } catch (err: any) {
    // Unique-Constraint-Violation → bereits vorhanden
    if (err.code === '23505' || err.message?.includes('unique')) {
      const [existing] = await db.select()
        .from(webhookEvents)
        .where(eq(webhookEvents.externalEventId, input.externalEventId))
        .limit(1);
      return { isNew: false, existing };
    }
    throw err;
  }
}

export async function markEventProcessing(eventId: string): Promise<void> {
  await db.update(webhookEvents)
    .set({
      status: 'processing',
      attempts: sql`attempts + 1`,
      lastAttemptAt: new Date(),
    })
    .where(eq(webhookEvents.id, eventId));
}

export async function markEventCompleted(eventId: string): Promise<void> {
  await db.update(webhookEvents)
    .set({ status: 'completed', completedAt: new Date() })
    .where(eq(webhookEvents.id, eventId));
}

export async function markEventFailed(eventId: string, reason: string): Promise<void> {
  await db.update(webhookEvents)
    .set({
      status: 'failed',
      failureReason: reason.substring(0, 1024),
    })
    .where(eq(webhookEvents.id, eventId));
}

export async function getFailedEventsForRetry(limit = 50): Promise<WebhookEvent[]> {
  // Status = 'failed' AND attempts < 3 AND last_attempt_at < NOW() - 5min
  return db.select()
    .from(webhookEvents)
    .where(and(
      eq(webhookEvents.status, 'failed'),
      lt(sql`attempts`, 3),
      lt(webhookEvents.lastAttemptAt, sql`NOW() - INTERVAL '5 minutes'`),
    ))
    .limit(limit);
}
```

**Tests:**
- recordWebhookEvent: erstes Mal → `isNew: true`
- recordWebhookEvent: zweites Mal mit gleicher ID → `isNew: false`, `existing` zurückgegeben
- markEvent* Status-Transitionen korrekt
- getFailedEventsForRetry: nur failed-events mit `attempts < 3` und `last_attempt_at > 5min ago`
- Concurrency-Test: 10 parallele recordWebhookEvent-Calls mit gleicher ID → nur 1 erfolgreich, 9 bekommen existing

## Task 3: Stripe-Webhook-Route mit Idempotency-Wrapper

**Files:**
- Create: `packages/server/src/order/stripeWebhook.ts`
- Modify: `packages/server/src/server.ts` (Route registrieren)

**stripeWebhook.ts (Skizze):**
```typescript
import { Router, raw } from 'express';
import Stripe from 'stripe';
import { recordWebhookEvent, markEventProcessing, markEventCompleted, markEventFailed } from './webhookEvents';
import { logger } from '@/lib/logger';
import { env } from '@/lib/env';

const stripe = new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: '2024-12-18.acacia' });
const webhookSecret = env.STRIPE_WEBHOOK_SECRET;

export const stripeWebhookRouter = Router();

stripeWebhookRouter.post(
  '/api/stripe/webhook',
  // RAW body für Stripe-Signature-Validation
  raw({ type: 'application/json' }),
  async (req, res) => {
    const sig = req.headers['stripe-signature'];
    if (!sig) {
      logger.warn({ headers: req.headers }, 'Stripe webhook: missing signature');
      return res.status(400).send('Missing signature');
    }

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err: any) {
      logger.warn({ error: err.message }, 'Stripe webhook: signature verification failed');
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // 1. Idempotency: record + check
    const { isNew, existing } = await recordWebhookEvent({
      source: 'stripe',
      externalEventId: event.id,
      eventType: event.type,
      payload: event,
    });

    if (!isNew && existing?.status === 'completed') {
      logger.info({ eventId: event.id, type: event.type }, 'Stripe webhook: already processed, skip');
      return res.status(200).json({ received: true, duplicate: true });
    }

    // 2. Process
    try {
      await markEventProcessing(existing?.id ?? '');
      await processStripeEvent(event);
      await markEventCompleted(existing?.id ?? '');
      logger.info({ eventId: event.id, type: event.type }, 'Stripe webhook: processed');
      return res.status(200).json({ received: true });
    } catch (err: any) {
      logger.error({ error: err.message, eventId: event.id, type: event.type }, 'Stripe webhook: processing failed');
      await markEventFailed(existing?.id ?? '', err.message);
      // Return 500 → Stripe retries
      return res.status(500).send('Processing failed');
    }
  }
);

async function processStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case 'payment_intent.succeeded': {
      const pi = event.data.object as Stripe.PaymentIntent;
      // orderService.markPaid(orderId, stripePaymentIntentId)
      await orderService.markPaidByPaymentIntent(pi.id, { paidAt: new Date() });
      break;
    }
    case 'payment_intent.payment_failed': {
      const pi = event.data.object as Stripe.PaymentIntent;
      await orderService.markPaymentFailed(pi.id, { reason: pi.last_payment_error?.message });
      break;
    }
    case 'charge.refunded': {
      const charge = event.data.object as Stripe.Charge;
      await orderService.refundByChargeId(charge.id);
      break;
    }
    case 'account.updated': {
      // Producer-Stripe-Connect-Account-Status-Update
      const account = event.data.object as Stripe.Account;
      await producerService.updateStripeAccountStatus(account.id, {
        chargesEnabled: account.charges_enabled,
        payoutsEnabled: account.payouts_enabled,
        detailsSubmitted: account.details_submitted,
      });
      break;
    }
    default:
      logger.info({ type: event.type }, 'Stripe webhook: unhandled event type');
  }
}
```

**server.ts (Route registrieren):**
```typescript
import { stripeWebhookRouter } from '@/order/stripeWebhook';
app.use(stripeWebhookRouter);
```

**Tests:**
- **Signature-Validation:** Request mit falscher Signature → 400, kein DB-Insert
- **Erstverarbeitung:** Gültige Signature + neue Event-ID → DB-Insert + Processing + 200
- **Duplikat:** Zweiter Request mit gleicher Event-ID + completed-status → 200 mit `{duplicate: true}`, kein zweiter Process
- **Duplikat während Processing:** Race-Condition-Test → nur 1 Prozess läuft
- **Failure-Handling:** Exception in processStripeEvent → Status = 'failed', 500 zurück, Stripe retry
- **payment_intent.succeeded → markPaid** Mock-Test
- **charge.refunded → refund** Mock-Test
- **account.updated → updateStripeAccountStatus** Mock-Test
- **Unhandled event type** → kein Error, nur Log

## Task 4: Retry-Worker für failed Webhook-Events

**Files:**
- Create: `packages/server/src/workers/webhookRetry.ts` (BullMQ-Worker)

**webhookRetry.ts (Skizze):**
```typescript
import { Worker } from 'bullmq';
import { getFailedEventsForRetry, markEventProcessing, markEventCompleted, markEventFailed } from '@/order/webhookEvents';
import { logger } from '@/lib/logger';

const RETRY_DELAYS_MS = [5_000, 30_000, 300_000]; // 5s, 30s, 5min
const MAX_ATTEMPTS = 3;

export const webhookRetryWorker = new Worker(
  'webhook-retry',
  async (job) => {
    const events = await getFailedEventsForRetry();
    logger.info({ count: events.length }, 'Webhook retry: processing failed events');

    for (const event of events) {
      try {
        await markEventProcessing(event.id);

        if (event.source === 'stripe') {
          const stripeEvent = event.payload as Stripe.Event;
          await processStripeEvent(stripeEvent);
        }

        await markEventCompleted(event.id);
        logger.info({ eventId: event.externalEventId, type: event.eventType }, 'Webhook retry: succeeded');
      } catch (err: any) {
        const newAttempts = event.attempts + 1;
        if (newAttempts >= MAX_ATTEMPTS) {
          await markEventFailed(event.id, `Max retries reached: ${err.message}`);
          // TODO: Send Alert to Sentry/PagerDuty
          logger.error({ eventId: event.externalEventId, attempts: newAttempts }, 'Webhook retry: max attempts reached');
        } else {
          await markEventFailed(event.id, err.message);
          logger.warn({ eventId: event.externalEventId, attempts: newAttempts }, 'Webhook retry: failed, will retry');
        }
      }
    }
  },
  { connection: redisConnection, concurrency: 1 }
);

// Cron-Schedule: alle 5 Minuten
webhookRetryWorker.on('completed', (job) => {
  logger.info({ jobId: job.id }, 'Webhook retry job completed');
});
```

**Bootstrap (in server.ts):**
```typescript
import { scheduleWebhookRetry } from '@/workers/webhookRetry';

// Alle 5 Minuten
scheduleWebhookRetry('*/5 * * * *');
```

**Tests:**
- Retry-Worker holt nur failed events mit `attempts < 3` UND `last_attempt_at > 5min ago`
- Bei Erfolg → Status = 'completed'
- Bei Failure und attempts < 3 → Status bleibt 'failed', attempts++
- Bei Failure und attempts >= 3 → Status bleibt 'failed', failure_reason = "Max retries reached"
- Cron-Schedule korrekt registriert

## Task 5: Sentry-Alert bei permanent-failed Webhooks

**Files:**
- Create: `packages/server/src/workers/webhookDeadLetter.ts`
- Modify: `packages/server/src/lib/sentry.ts` (existiert aus Welle 8)

**webhookDeadLetter.ts (Skizze):**
```typescript
import { Worker } from 'bullmq';
import { getDeadLetterEvents } from '@/order/webhookEvents';
import { sentryCapture } from '@/lib/sentry';

export const webhookDeadLetterWorker = new Worker(
  'webhook-dead-letter',
  async (job) => {
    const deadEvents = await getDeadLetterEvents(); // attempts >= 3
    for (const event of deadEvents) {
      sentryCapture({
        level: 'error',
        message: `Webhook ${event.source}/${event.eventType} permanently failed`,
        extra: {
          externalEventId: event.externalEventId,
          attempts: event.attempts,
          failureReason: event.failureReason,
          payload: event.payload,
        },
      });
    }
  },
  { connection: redisConnection, concurrency: 1 }
);
```

**Tests:**
- Events mit `attempts >= 3` werden an Sentry gemeldet
- Keine Duplikate (max 1x pro Event-ID)

## Task 6: Admin-UI für Webhook-Monitoring

**Files:**
- Create: `packages/webapp/src/pages/admin/WebhookMonitor.tsx`
- Modify: `packages/webapp/src/lib/api/admin.ts` (API-Wrapper)

**WebhookMonitor.tsx (Skizze — Tabelle mit Status-Badges):**
```typescript
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export function WebhookMonitor() {
  const { data: events = [] } = useQuery({
    queryKey: ['webhook-events'],
    queryFn: () => fetch('/api/admin/webhook-events?limit=100').then((r) => r.json()),
    refetchInterval: 10_000,
  });

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Webhook Monitor</h1>

      <div className="space-y-2">
        {events.map((event) => (
          <Card key={event.id}>
            <CardContent className="p-4 flex items-center gap-4">
              <Badge variant={event.status === 'completed' ? 'success' : event.status === 'failed' ? 'destructive' : 'default'}>
                {event.status}
              </Badge>
              <span className="font-mono text-sm">{event.source}/{event.eventType}</span>
              <span className="text-xs text-on-surface/60">{event.externalEventId}</span>
              <span className="text-xs text-on-surface/60 ml-auto">
                {event.attempts} attempts · {new Date(event.createdAt).toLocaleString('de-DE')}
              </span>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
```

**API-Route `GET /api/admin/webhook-events`:**
- Nur Admin-Auth
- Pagination (limit, offset)
- Filter (status, source, date range)
- Sortable columns

**Tests:**
- Tabelle rendert alle Webhook-Events
- Status-Badge-Farben korrekt
- Auto-Refresh alle 10s
- Filter funktionieren

## Definition of Done

- [ ] `webhook_events` DB-Tabelle mit Drizzle-Schema + Migration
- [ ] Idempotency-Service: `recordWebhookEvent` mit Unique-Constraint-Handling
- [ ] Stripe-Webhook-Route `/api/stripe/webhook` mit RAW-Body + Signature-Validation
- [ ] 4 Event-Typen: payment_intent.succeeded, payment_intent.payment_failed, charge.refunded, account.updated
- [ ] State-Transitions: received → processing → completed | failed
- [ ] Retry-Worker (cron 5min) für failed events (max 3 attempts)
- [ ] Sentry-Alert bei permanent-failed Webhooks (Dead-Letter)
- [ ] Admin-UI für Webhook-Monitoring mit Auto-Refresh
- [ ] Tests: ≥ 80% Coverage inkl. Concurrency-Test
- [ ] All Quality-Gates PASSED

## Notes

- Idempotency-Key ist die Stripe-Event-ID (nicht PaymentIntent-ID!), weil Stripe bei Retries den gleichen Event wieder schickt
- 3 Retry-Attempts mit Backoff (5s/30s/5min) sind Standard für Payment-Webhooks
- Sentry-Alert bei permanent-fail ist critical, weil verlorene Payments = verlorene Umsätze
- Admin-UI ist Nice-to-have, aber extrem hilfreich für Debugging bei Stripe-Issues
- Pattern (idempotency + retry + dead-letter) ist auch für andere Webhook-Quellen (Mailgun, Twilio) wiederverwendbar
