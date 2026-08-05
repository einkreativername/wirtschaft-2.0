/**
 * Push-Service (Welle 4 Plan 05)
 *
 * VAPID web-push wrapper:
 * - sendPushToUser / sendPushToUsers
 * - 410/404 → auto-delete dead subscriptions
 * - enabled=false subscriptions are skipped
 */
import webpush from 'web-push';
import { and, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { pushSubscriptions } from '../../db/schema.js';
import { env } from '../../lib/env.js';
import { logger } from '../../lib/logger.js';

let vapidConfigured = false;

export function configureVapid(): boolean {
  if (vapidConfigured) return true;
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
    logger.warn('VAPID keys missing — push send is disabled until keys are set');
    return false;
  }
  webpush.setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
  vapidConfigured = true;
  return true;
}

/** Test-only: reset VAPID config flag */
export function __resetVapidForTesting(): void {
  vapidConfigured = false;
}

export interface PushPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: {
    url?: string;
    orderId?: string | number;
    messageId?: string | number;
    productId?: string | number;
    notificationId?: string | number;
    type?: string;
  };
  actions?: Array<{ action: string; title: string; icon?: string }>;
  requireInteraction?: boolean;
  silent?: boolean;
  vibrate?: number[];
}

export interface SendResult {
  success: number;
  failed: number;
  errors: Array<{ subscriptionId: string; statusCode: number; message: string }>;
}

export async function subscribePush(input: {
  userId: number;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string;
  language?: string;
}): Promise<{ id: number; endpoint: string }> {
  const [row] = await db
    .insert(pushSubscriptions)
    .values({
      userId: input.userId,
      endpoint: input.endpoint,
      p256dh: input.p256dh,
      auth: input.auth,
      userAgent: input.userAgent,
      language: input.language ?? 'de',
      enabled: true,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        userId: input.userId,
        p256dh: input.p256dh,
        auth: input.auth,
        userAgent: input.userAgent,
        language: input.language ?? 'de',
        enabled: true,
        updatedAt: new Date(),
      },
    })
    .returning({ id: pushSubscriptions.id, endpoint: pushSubscriptions.endpoint });

  return row;
}

export async function unsubscribePush(userId: number, endpoint: string): Promise<boolean> {
  const deleted = await db
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)))
    .returning({ id: pushSubscriptions.id });
  return deleted.length > 0;
}

export async function listPushStatus(userId: number) {
  const subscriptions = await db
    .select({
      id: pushSubscriptions.id,
      userAgent: pushSubscriptions.userAgent,
      enabled: pushSubscriptions.enabled,
      createdAt: pushSubscriptions.createdAt,
      endpoint: pushSubscriptions.endpoint,
    })
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId));

  return {
    count: subscriptions.length,
    enabled: subscriptions.some((s) => s.enabled),
    devices: subscriptions.map((s) => ({
      id: s.id,
      userAgent: s.userAgent,
      enabled: s.enabled,
      createdAt: s.createdAt,
    })),
  };
}

export async function togglePush(userId: number, enabled: boolean): Promise<{ enabled: boolean }> {
  await db
    .update(pushSubscriptions)
    .set({ enabled, updatedAt: new Date() })
    .where(eq(pushSubscriptions.userId, userId));
  return { enabled };
}

export async function sendPushToUser(userId: number, payload: PushPayload): Promise<SendResult> {
  if (!configureVapid()) {
    return { success: 0, failed: 0, errors: [] };
  }

  const subscriptions = await db
    .select()
    .from(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.enabled, true)));

  if (subscriptions.length === 0) {
    logger.info({ userId }, 'Push: no subscriptions for user');
    return { success: 0, failed: 0, errors: [] };
  }

  const results = await Promise.allSettled(
    subscriptions.map((sub) =>
      webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        JSON.stringify(payload),
        { TTL: 86_400 },
      ),
    ),
  );

  const sendResult: SendResult = { success: 0, failed: 0, errors: [] };

  for (let i = 0; i < results.length; i++) {
    const result = results[i]!;
    const sub = subscriptions[i]!;

    if (result.status === 'fulfilled') {
      sendResult.success++;
      await db
        .update(pushSubscriptions)
        .set({ lastUsedAt: new Date(), updatedAt: new Date() })
        .where(eq(pushSubscriptions.id, sub.id));
    } else {
      sendResult.failed++;
      const err = result.reason as { statusCode?: number; message?: string };
      const statusCode = err?.statusCode ?? 0;
      sendResult.errors.push({
        subscriptionId: String(sub.id),
        statusCode,
        message: err?.message ?? 'Unknown error',
      });

      // 410 Gone / 404 Not Found → dead subscription, delete
      if (statusCode === 410 || statusCode === 404) {
        logger.info({ subscriptionId: sub.id, userId }, 'Push: subscription expired, removing');
        await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id));
      }
    }
  }

  logger.info(
    { userId, success: sendResult.success, failed: sendResult.failed },
    'Push: send result',
  );
  return sendResult;
}

export async function sendPushToUsers(
  userIds: number[],
  payload: PushPayload,
): Promise<SendResult> {
  const results = await Promise.all(userIds.map((userId) => sendPushToUser(userId, payload)));
  return results.reduce(
    (acc, r) => ({
      success: acc.success + r.success,
      failed: acc.failed + r.failed,
      errors: [...acc.errors, ...r.errors],
    }),
    { success: 0, failed: 0, errors: [] as SendResult['errors'] },
  );
}

/** Notification type helpers (5 types from plan) */
export const PushTypes = {
  messageReceived: (messageId: number, preview: string): PushPayload => ({
    title: 'Neue Nachricht',
    body: preview,
    tag: `message-${messageId}`,
    data: { type: 'message_received', messageId, url: `/messages` },
  }),
  orderStatus: (orderId: number, status: string): PushPayload => ({
    title: 'Bestellstatus aktualisiert',
    body: `Deine Bestellung #${orderId} ist jetzt: ${status}`,
    tag: `order-${orderId}`,
    data: { type: 'order_status', orderId, url: `/orders/${orderId}` },
  }),
  pickupReminder: (orderId: number, when: string): PushPayload => ({
    title: 'Abhol-Erinnerung',
    body: `Abholung für Bestellung #${orderId}: ${when}`,
    tag: `pickup-${orderId}`,
    data: { type: 'pickup_reminder', orderId, url: `/orders/${orderId}` },
  }),
  producerUpdate: (groupName: string, url = '/discover'): PushPayload => ({
    title: 'Update von deinem Produzenten',
    body: groupName,
    tag: 'producer-update',
    data: { type: 'producer_update', url },
  }),
  betaLaunch: (): PushPayload => ({
    title: 'WIRtschaft Beta',
    body: 'Die Beta ist live — entdecke regionale Produkte in deiner Nähe.',
    tag: 'beta-launch',
    data: { type: 'beta_launch', url: '/discover' },
  }),
  favoriteGroupNewProduct: (productName: string, groupName: string, productId: number): PushPayload => ({
    title: `Neues Produkt: ${productName}`,
    body: `${groupName} hat ein neues Produkt veröffentlicht`,
    tag: `favorite-group-new-product-${productId}`,
    data: { type: 'favorite_group_new_product', productId, url: `/products/${productId}` },
  }),
} as const;
