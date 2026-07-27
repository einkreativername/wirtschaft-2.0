import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { sql } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@localhost:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
const { users, notifications } = await import('../../../db/schema.js');
const { notificationService } = await import('../notificationService.js');

async function cleanup() {
  await db.execute(sql`
    DELETE FROM wirtschaft2.notifications WHERE user_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'notif-test%');
    DELETE FROM wirtschaft2.users WHERE email LIKE 'notif-test%';
  `);
}

async function setup() {
  const [user] = await db.insert(users).values({
    email: 'notif-test@wirtschaft.local',
    firstName: 'Notif', lastName: 'Test',
  }).returning();
  return { user };
}

describe('notificationService', () => {
  beforeEach(async () => { await cleanup(); });
  afterAll(async () => { await cleanup(); });

  describe('create', () => {
    it('creates a notification with default icon', async () => {
      const { user } = await setup();
      const n = await notificationService.create({
        userId: user.id,
        type: 'order_confirmed',
        title: 'Bestellung bestätigt',
        body: 'Deine Bestellung #5 wurde bestätigt',
        link: '/orders/5',
      });
      expect(n).toBeDefined();
      expect(n.type).toBe('order_confirmed');
      expect(n.title).toBe('Bestellung bestätigt');
      expect(n.icon).toBe('check_circle'); // default for order_confirmed
      expect(n.readAt).toBeNull();
    });
  });

  describe('listForUser', () => {
    it('lists paginated notifications (newest first)', async () => {
      const { user } = await setup();
      await notificationService.create({ userId: user.id, type: 'order_confirmed', title: 'A' });
      await notificationService.create({ userId: user.id, type: 'order_ready', title: 'B' });
      const list = await notificationService.listForUser(user.id, { page: 1, limit: 10 });
      expect(list.length).toBe(2);
      expect(list[0].title).toBe('B'); // newest first
    });

    it('onlyUnread filter', async () => {
      const { user } = await setup();
      const a = await notificationService.create({ userId: user.id, type: 'order_confirmed', title: 'A' });
      await notificationService.create({ userId: user.id, type: 'order_ready', title: 'B' });
      await notificationService.markRead(user.id, a.id);
      const unread = await notificationService.listForUser(user.id, { onlyUnread: true });
      expect(unread.length).toBe(1);
      expect(unread[0].title).toBe('B');
    });
  });

  describe('unreadCount', () => {
    it('returns correct count', async () => {
      const { user } = await setup();
      await notificationService.create({ userId: user.id, type: 'order_confirmed', title: 'A' });
      await notificationService.create({ userId: user.id, type: 'order_ready', title: 'B' });
      await notificationService.create({ userId: user.id, type: 'order_completed', title: 'C' });
      const count = await notificationService.unreadCount(user.id);
      expect(count).toBe(3);
    });
  });

  describe('markRead', () => {
    it('marks single notification as read', async () => {
      const { user } = await setup();
      const n = await notificationService.create({ userId: user.id, type: 'order_confirmed', title: 'A' });
      expect(n.readAt).toBeNull();
      const updated = await notificationService.markRead(user.id, n.id);
      expect(updated?.readAt).not.toBeNull();
    });

    it('returns null for non-existent notification', async () => {
      const { user } = await setup();
      const result = await notificationService.markRead(user.id, 999999);
      expect(result).toBeNull();
    });
  });

  describe('markAllRead', () => {
    it('marks all unread as read', async () => {
      const { user } = await setup();
      await notificationService.create({ userId: user.id, type: 'order_confirmed', title: 'A' });
      await notificationService.create({ userId: user.id, type: 'order_ready', title: 'B' });
      const markedCount = await notificationService.markAllRead(user.id);
      expect(markedCount).toBe(2);
      const count = await notificationService.unreadCount(user.id);
      expect(count).toBe(0);
    });
  });
});
