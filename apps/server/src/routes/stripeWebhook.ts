/**
 * Stripe-Webhook-Handler (Welle 5 Plan 04)
 *
 * Empfängt Stripe-Webhooks (mit RAW-Body für Signature-Verification).
 * - Idempotency via stripe_webhook_events.event_id
 * - Behandelt: payment_intent.succeeded, payment_intent.payment_failed, charge.refunded
 */
import { Router, raw } from 'express';
import { db } from '../db/client.js';
import { orders, payments, stripeWebhookEvents } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { verifyWebhook } from '../modules/payments/paymentService.js';
import { logger } from '../lib/logger.js';
import { sendError } from '../lib/error.js';

import { Router as RouterType } from "express";
export const stripeWebhookRouter: RouterType = Router();

stripeWebhookRouter.post('/webhooks/stripe', raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  if (!sig) {
    sendError(res, 400, 'Missing stripe-signature header', 'BAD_REQUEST');
    return;
  }

  // Verify signature
  let event;
  try {
    event = verifyWebhook(req.body.toString(), sig as string);
  } catch (err) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- external Stripe SDK error
    const message = err instanceof Error ? err.message : String(err);
    logger.warn({ err: message }, 'Stripe webhook signature invalid');
    sendError(res, 400, `Webhook Error: ${message}`, 'BAD_REQUEST');
    return;
  }

  // Idempotency-Check
  const existing = await db.select()
    .from(stripeWebhookEvents)
    .where(eq(stripeWebhookEvents.eventId, event.id))
    .limit(1);
  if (existing[0]) {
    logger.info({ eventId: event.id, type: event.type }, 'Stripe webhook already processed (idempotent)');
    res.json({ received: true, idempotent: true });
    return;
  }

  // Record event
  await db.insert(stripeWebhookEvents).values({
    eventId: event.id,
    eventType: event.type,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Stripe event stored as JSON
    payload: event as any,
  });

  // Handle events
  try {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Stripe SDK type is generic
        const pi = event.data.object as any;
        const [order] = await db.select().from(orders).where(eq(orders.stripePaymentIntentId, pi.id)).limit(1);
        if (!order) {
          logger.warn({ piId: pi.id }, 'Order not found for succeeded payment (race condition?)');
          break;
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
        logger.info({ orderId: order.id, piId: pi.id }, 'Order CONFIRMED via Stripe webhook');
        break;
      }

      case 'payment_intent.payment_failed': {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Stripe SDK type is generic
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
          logger.info({ orderId: order.id, piId: pi.id, reason: pi.last_payment_error?.message }, 'Payment FAILED recorded');
        }
        // Order bleibt in PENDING (User kann retry)
        break;
      }

      case 'charge.refunded': {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Stripe SDK type is generic
        const charge = event.data.object as any;
        const piId = charge.payment_intent;
        if (!piId) break;
        const [order] = await db.select().from(orders).where(eq(orders.stripePaymentIntentId, piId)).limit(1);
        if (order) {
          await db.update(orders)
            .set({ status: 'REFUNDED', updatedAt: new Date() })
            .where(eq(orders.id, order.id));
          await db.insert(payments).values({
            orderId: order.id,
            stripePaymentIntentId: piId,
            amountCents: charge.amount_refunded,
            currency: charge.currency.toUpperCase(),
            status: 'REFUNDED',
            stripeChargeId: charge.id,
          });
          logger.info({ orderId: order.id, piId, refundAmount: charge.amount_refunded }, 'Order REFUNDED via Stripe webhook');
        }
        break;
      }

      default:
        logger.debug({ type: event.type, eventId: event.id }, 'Stripe webhook received (unhandled)');
    }

    res.json({ received: true });
  } catch (err) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- pino logger accepts any
    const message = err instanceof Error ? err.message : String(err);
    logger.error({ err: message, eventId: event.id, type: event.type }, 'Stripe webhook processing failed');
    sendError(res, 500, 'Webhook processing failed', 'INTERNAL_ERROR');
  }
});
