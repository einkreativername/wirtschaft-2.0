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

/**
 * Welle 11 #11-2: Pilot-Region Status-Email Template-Renderer
 *
 * Templates inline (kein MJML-Setup nötig — das kommt in Welle 11 #11-4).
 * i18n via simple key-lookup (DE + EN).
 */
function renderPilotStatusEmail(
  newStatus: 'ACTIVE' | 'ARCHIVED',
  pilotName: string,
  municipality: string,
  reason: string | null,
  locale: 'de' | 'en',
): { subject: string; body: string } {
  if (locale === 'en') {
    if (newStatus === 'ACTIVE') {
      return {
        subject: `Your pilot region "${pilotName}" is now active`,
        body: `Hello,\n\nYour pilot region "${pilotName}" for ${municipality} has been approved and is now ACTIVE.\n\nWhat you can do now:\n- Invite local producers and consumers via the municipal dashboard\n- Configure your edge nodes (LEAF / CLUSTER_HEAD / MUNICIPAL)\n- Set up service ZIP codes in your profile\n\nDashboard: ${getBaseUrl()}/municipal\n\nWelcome to WIRtschaft / Digital Dorflife!\n\n— The wirtschaft-Team`,
      };
    }
    return {
      subject: `Pilot region "${pilotName}" archived`,
      body: `Hello,\n\nYour pilot region "${pilotName}" for ${municipality} has been archived.\n\n${reason ? `Reason: ${reason}\n\n` : ''}If you have questions, please contact support@wirtschaft.knaux.eu.\n\n— The wirtschaft-Team`,
    };
  }
  // DE (default)
  if (newStatus === 'ACTIVE') {
    return {
      subject: `Ihre Pilot-Region "${pilotName}" ist jetzt aktiv`,
      body: `Hallo,\n\nIhre Pilot-Region "${pilotName}" für ${municipality} wurde freigegeben und ist jetzt ACTIVE.\n\nWas Sie jetzt tun können:\n- Lokale Produzenten und Konsumenten über das Municipal-Dashboard einladen\n- Edge-Nodes konfigurieren (LEAF / CLUSTER_HEAD / MUNICIPAL)\n- Service-PLZ in Ihrem Profil hinterlegen\n\nDashboard: ${getBaseUrl()}/municipal\n\nWillkommen bei WIRtschaft / Digital Dorflife!\n\n— Ihr wirtschaft-Team`,
    };
  }
  return {
    subject: `Pilot-Region "${pilotName}" archiviert`,
    body: `Hallo,\n\nIhre Pilot-Region "${pilotName}" für ${municipality} wurde archiviert.\n\n${reason ? `Grund: ${reason}\n\n` : ''}Bei Fragen wenden Sie sich an support@wirtschaft.knaux.eu.\n\n— Ihr wirtschaft-Team`,
  };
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

  /**
   * Welle 11 #11-2: Pilot-Region Status-Change Emails
   *
   * Sendet Email an Pilot-Region-Contact bei:
   * - PENDING → ACTIVE (Welcome)
   * - ACTIVE/APPROVED → ARCHIVED (Benachrichtigung)
   *
   * DLQ-Pattern: Email-Fehler werden geloggt, blockieren aber NICHT den Status-Change.
   * Recipient = municipal_profiles.contactEmail (Fallback auf users.email).
   */
  async sendPilotStatusEmail(
    pilotRegionId: number,
    newStatus: 'ACTIVE' | 'ARCHIVED',
    reason: string | null,
    locale: 'de' | 'en' = 'de',
  ): Promise<void> {
    try {
      const { pilotRegions, municipalProfiles, users } = await import('../../db/schema.js');
      const { eq } = await import('drizzle-orm');
      const { db } = await import('../../db/client.js');
      const [pr] = await db
        .select()
        .from(pilotRegions)
        .where(eq(pilotRegions.id, pilotRegionId))
        .limit(1);
      if (!pr) {
        logger.warn({ pilotRegionId }, 'Pilot-Region not found for status email');
        return;
      }
      const [profile] = await db
        .select({ contactEmail: municipalProfiles.contactEmail })
        .from(municipalProfiles)
        .where(eq(municipalProfiles.userId, pr.municipalUserId))
        .limit(1);
      const [user] = await db
        .select({ email: users.email })
        .from(users)
        .where(eq(users.id, pr.municipalUserId))
        .limit(1);
      const to = profile?.contactEmail ?? user?.email;
      if (!to) {
        logger.warn({ pilotRegionId }, 'No contact email for pilot-region status change');
        return;
      }
      const municipality = await import('../../db/schema.js').then((m) =>
        db
          .select({ municipality: m.municipalProfiles.municipality })
          .from(municipalProfiles)
          .where(eq(municipalProfiles.userId, pr.municipalUserId))
          .limit(1),
      );
      const muniName = municipality[0]?.municipality ?? pr.name;
      const { subject, body } = renderPilotStatusEmail(newStatus, pr.name, muniName, reason, locale);
      await buildEmail({ to, subject, body });
      logger.info({ pilotRegionId, newStatus, to, locale }, 'Email: pilot status change sent');
    } catch (err) {
      // Email-Fehler dürfen Status-Change NICHT blockieren
      logger.error({ err, pilotRegionId, newStatus }, 'Email: pilot status change failed (non-blocking)');
    }
  },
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
