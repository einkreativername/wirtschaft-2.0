/**
 * Email-Notifications (Welle 7 Plan 05)
 *
 * Transactionelle Emails bei wichtigen Order-Events.
 * Provider: Resend (Production) / Pino-Logger (Dev).
 */
import { db } from '../../db/client.js';
import { orders, users, groups } from '../../db/schema.js';
import { eq } from 'drizzle-orm';
import { sendEmail, getBaseUrl } from '../../lib/email.js';
import { logger } from '../../lib/logger.js';

export interface OrderEmailContext {
  orderId: number;
  groupId: number;
  status: string;
  consumerName: string;
  consumerEmail: string;
  producerEmail: string;
  totalCents: number;
  groupName: string;
}

async function loadOrderContext(orderId: number): Promise<OrderEmailContext | null> {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
  if (!order) return null;
  const [consumer] = await db.select().from(users).where(eq(users.id, order.consumerId));
  const [group] = await db.select().from(groups).where(eq(groups.id, order.groupId));
  if (!consumer || !group) return null;
  // Producer: der erste OWNER der Group
  const { userGroups } = await import('../../db/schema.js');
  const [producerMembership] = await db
    .select()
    .from(userGroups)
    .where(eq(userGroups.groupId, order.groupId));
  let producerEmail = 'noreply@wirtschaft.local';
  if (producerMembership) {
    const [producer] = await db.select().from(users).where(eq(users.id, producerMembership.userId));
    if (producer) producerEmail = producer.email;
  }
  return {
    orderId,
    groupId: order.groupId,
    status: order.status,
    consumerName: [consumer.firstName, consumer.lastName].filter(Boolean).join(' ') || 'Kunde',
    consumerEmail: consumer.email,
    producerEmail,
    totalCents: order.totalCents,
    groupName: group.name,
  };
}

function buildEmail(opts: {
  to: string;
  subject: string;
  body: string;
}) {
  return sendEmail({
    to: opts.to,
    subject: opts.subject,
    text: opts.body,
    html: `<p>${opts.body.replace(/\n/g, '<br>')}</p>`,
  });
}

export const emailService = {
  /** Wird aufgerufen wenn Status auf CONFIRMED geht */
  async onOrderConfirmed(orderId: number) {
    const ctx = await loadOrderContext(orderId);
    if (!ctx) return;
    const url = `${getBaseUrl()}/orders/${orderId}`;
    await buildEmail({
      to: ctx.consumerEmail,
      subject: `Deine Bestellung #${orderId} ist bestätigt ✓`,
      body: `Hallo ${ctx.consumerName},\n\ndeine Bestellung bei ${ctx.groupName} wurde bestätigt.\n\nBestellung: #${orderId}\nBetrag: ${(ctx.totalCents / 100).toFixed(2)} €\n\nDetails: ${url}\n\nViele Grüße,\nDein wirtschaft-Team`,
    });
    // Welle 9-03: Auch In-App-Notification erstellen
    const { notificationService } = await import('./notificationService.js');
    const { orders } = await import('../../db/schema.js');
    const { eq } = await import('drizzle-orm');
    const { db } = await import('../../db/client.js');
    const [orderRow] = await db.select().from(orders).where(eq(orders.id, orderId));
    if (orderRow) {
      await notificationService.create({
        userId: orderRow.consumerId,
        type: 'order_confirmed',
        title: 'Bestellung bestätigt',
        body: `Deine Bestellung #${orderId} bei ${ctx.groupName} wurde bestätigt.`,
        link: `/orders/${orderId}`,
      }).catch((err) => logger.error({ err }, 'Notification create failed'));
    }
    logger.info({ orderId, to: ctx.consumerEmail }, 'Email: order confirmed sent');
  },

  /** Wird aufgerufen wenn Status auf READY geht */
  async onOrderReady(orderId: number) {
    const ctx = await loadOrderContext(orderId);
    if (!ctx) return;
    const url = `${getBaseUrl()}/orders/${orderId}`;
    await buildEmail({
      to: ctx.consumerEmail,
      subject: `Deine Bestellung #${orderId} ist abholbereit 📦`,
      body: `Hallo ${ctx.consumerName},\n\ndeine Bestellung bei ${ctx.groupName} ist abholbereit!\n\nBestellung: #${orderId}\n\nAbholung: ${url}\n\nViele Grüße,\nDein wirtschaft-Team`,
    });
    logger.info({ orderId, to: ctx.consumerEmail }, 'Email: order ready sent');
  },

  /** Wird aufgerufen wenn Status auf COMPLETED geht */
  async onOrderCompleted(orderId: number) {
    const ctx = await loadOrderContext(orderId);
    if (!ctx) return;
    const url = `${getBaseUrl()}/orders/${orderId}`;
    // An Consumer
    await buildEmail({
      to: ctx.consumerEmail,
      subject: `Bestellung #${orderId} abgeschlossen 🎉`,
      body: `Hallo ${ctx.consumerName},\n\nvielen Dank für deine Bestellung bei ${ctx.groupName}!\n\nBewerte jetzt dein Produkt: ${url}\n\nViele Grüße,\nDein wirtschaft-Team`,
    });
    // An Producer
    await buildEmail({
      to: ctx.producerEmail,
      subject: `Bestellung #${orderId} erfolgreich abgeschlossen`,
      body: `Hallo,\n\ndie Bestellung #${orderId} von ${ctx.consumerName} wurde abgeschlossen.\n\nUmsatz: ${(ctx.totalCents / 100).toFixed(2)} €\n\nDetails: ${url}\n\nViele Grüße,\nDein wirtschaft-Team`,
    });
    logger.info({ orderId }, 'Email: order completed sent (consumer + producer)');
  },

  /** Wird aufgerufen wenn Status auf CANCELED geht */
  async onOrderCanceled(orderId: number) {
    const ctx = await loadOrderContext(orderId);
    if (!ctx) return;
    const url = `${getBaseUrl()}/orders/${orderId}`;
    await buildEmail({
      to: ctx.consumerEmail,
      subject: `Bestellung #${orderId} storniert`,
      body: `Hallo ${ctx.consumerName},\n\ndeine Bestellung #${orderId} bei ${ctx.groupName} wurde storniert.\n\nDetails: ${url}\n\nViele Grüße,\nDein wirtschaft-Team`,
    });
    logger.info({ orderId, to: ctx.consumerEmail }, 'Email: order canceled sent');
  },

  /** Wird aufgerufen wenn Payment FAILED */
  async onPaymentFailed(orderId: number) {
    const ctx = await loadOrderContext(orderId);
    if (!ctx) return;
    const url = `${getBaseUrl()}/orders/${orderId}`;
    await buildEmail({
      to: ctx.consumerEmail,
      subject: `Zahlung für Bestellung #${orderId} fehlgeschlagen ⚠️`,
      body: `Hallo ${ctx.consumerName},\n\ndie Zahlung für deine Bestellung #${orderId} ist fehlgeschlagen.\n\nBitte versuche es erneut: ${url}\n\nViele Grüße,\nDein wirtschaft-Team`,
    });
    logger.info({ orderId, to: ctx.consumerEmail }, 'Email: payment failed sent');
  },

  /** Wird aufgerufen wenn eine neue Bestellung eingeht */
  async onNewOrder(orderId: number) {
    const ctx = await loadOrderContext(orderId);
    if (!ctx) return;
    const url = `${getBaseUrl()}/groups/${ctx.groupId}/orders`;
    await buildEmail({
      to: ctx.producerEmail,
      subject: `Neue Bestellung #${orderId} eingegangen! 🚀`,
      body: `Hallo,\n\neine neue Bestellung von ${ctx.consumerName} ist eingegangen.\n\nBestellung: #${orderId}\nBetrag: ${(ctx.totalCents / 100).toFixed(2)} €\n\nVerwalten: ${url}\n\nViele Grüße,\nDein wirtschaft-Team`,
    });
    logger.info({ orderId, to: ctx.producerEmail }, 'Email: new order sent to producer');
  },
};
