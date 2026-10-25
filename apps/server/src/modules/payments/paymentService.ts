/**
 * Payment-Service (Stripe PaymentIntents + Webhook-Signature)
 *
 * Welle 5 Plan 04: Stripe PaymentIntents statt Checkout-Sessions
 * (volle UI-Kontrolle via Stripe-React Elements).
 *
 * Idempotency für Webhook-Events läuft in `stripe_webhook_events` Tabelle
 * (siehe route-Handler, NICHT hier).
 */
import Stripe from 'stripe';
import { env } from '../../lib/env.js';
import { DomainError } from '../../lib/error.js';
import { logger } from '../../lib/logger.js';

export class PaymentsUnavailableError extends DomainError {
  constructor() {
    super('Payments are not configured', 'PAYMENTS_UNAVAILABLE', 503);
    this.name = 'PaymentsUnavailableError';
  }
}

const stripeSecretKey = env.STRIPE_SECRET_KEY;
if (!stripeSecretKey && process.env.NODE_ENV !== 'test') {
  logger.warn('⚠️  STRIPE_SECRET_KEY not set. Payment-Features disabled.');
}

export const stripe = stripeSecretKey
  ? new Stripe(stripeSecretKey, { apiVersion: '2025-02-24.acacia' as Stripe.LatestApiVersion })
  : null;

export interface CreatePaymentIntentInput {
  amountCents: number;
  currency?: string;
  metadata: Record<string, string>;
}

export async function createPaymentIntent(input: CreatePaymentIntentInput): Promise<Stripe.PaymentIntent> {
  if (!stripe) throw new PaymentsUnavailableError();
  return stripe.paymentIntents.create({
    amount: input.amountCents,
    currency: input.currency ?? 'eur',
    metadata: input.metadata,
    automatic_payment_methods: { enabled: true },
  });
}

export async function retrievePaymentIntent(id: string): Promise<Stripe.PaymentIntent> {
  if (!stripe) throw new Error('Stripe not configured');
  return stripe.paymentIntents.retrieve(id);
}

export function verifyWebhook(rawBody: string, signature: string): Stripe.Event {
  if (!stripe) throw new Error('Stripe not configured');
  const secret = env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error('STRIPE_WEBHOOK_SECRET not set');
  return stripe.webhooks.constructEvent(rawBody, signature, secret);
}
