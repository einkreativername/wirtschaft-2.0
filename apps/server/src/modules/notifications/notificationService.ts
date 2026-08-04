/**
 * In-App Notification Service (Welle 8 Plan 02)
 *
 * - create(): Notification anlegen
 * - listForUser(): Liste paginiert (neueste zuerst)
 * - markRead(): als gelesen markieren
 * - markAllRead(): alle ungelesenen markieren
 * - unreadCount(): Anzahl ungelesener
 */
import { db } from '../../db/client.js';
import { notifications } from '../../db/schema.js';
import { and, eq, isNull, desc, sql } from 'drizzle-orm';

export type NotificationType =
  | 'order_confirmed'
  | 'order_ready'
  | 'order_completed'
  | 'order_canceled'
  | 'payment_failed'
  | 'new_message'
  | 'new_order'
  | 'system';

export interface CreateNotificationInput {
  userId: number;
  type: NotificationType;
  title: string;
  body?: string;
  link?: string;
  icon?: string;
}

export interface NotificationListItem {
  id: number;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  icon: string | null;
  readAt: string | null;
  createdAt: string;
}

export const notificationService = {
  async create(input: CreateNotificationInput) {
    const [n] = await db.insert(notifications).values({
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body ?? null,
      link: input.link ?? null,
      icon: input.icon ?? defaultIcon(input.type),
    }).returning();

    // Welle 9-03: WebSocket-Push an User-Channel
    const { wsEmit } = await import('../../lib/websocket.js');
    wsEmit.notificationNew(input.userId, n);

    return n;
  },

  async listForUser(userId: number, options: { page?: number; limit?: number; onlyUnread?: boolean } = {}) {
    const page = options.page ?? 1;
    const limit = Math.min(50, options.limit ?? 20);
    const offset = (page - 1) * limit;
    const conditions = [eq(notifications.userId, userId)];
    if (options.onlyUnread) {
      conditions.push(isNull(notifications.readAt));
    }
    const items = await db
      .select()
      .from(notifications)
      .where(and(...conditions))
      .orderBy(desc(notifications.createdAt))
      .limit(limit)
      .offset(offset);
    return items;
  },

  async unreadCount(userId: number): Promise<number> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- raw SQL row
    const result: any = await db.execute(sql`
      SELECT COUNT(*)::INTEGER AS count
      FROM wirtschaft2.notifications
      WHERE user_id = ${userId} AND read_at IS NULL
    `);
    const arr = Array.isArray(result) ? result : (result.rows ?? []);
    return Number(arr[0]?.count ?? 0);
  },

  async markRead(userId: number, notificationId: number) {
    const [existing] = await db
      .select()
      .from(notifications)
      .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)));
    if (!existing) return null;
    if (existing.readAt) return existing;
    const [updated] = await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(eq(notifications.id, notificationId))
      .returning();
    return updated;
  },

  async markAllRead(userId: number) {
    const now = new Date();
    const result = await db
      .update(notifications)
      .set({ readAt: now })
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))
      .returning({ id: notifications.id });
    return result.length;
  },
};

function defaultIcon(type: NotificationType): string {
  switch (type) {
    case 'order_confirmed': return 'check_circle';
    case 'order_ready': return 'inventory_2';
    case 'order_completed': return 'celebration';
    case 'order_canceled': return 'cancel';
    case 'payment_failed': return 'error';
    case 'new_message': return 'chat';
    case 'new_order': return 'shopping_bag';
    case 'system': return 'info';
  }
}
