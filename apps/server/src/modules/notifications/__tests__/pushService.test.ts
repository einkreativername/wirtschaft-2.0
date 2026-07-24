import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL =
    'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}
process.env.VAPID_PUBLIC_KEY ??=
  'BPc-test-public-key-not-real-but-long-enough-for-config-xxxxxxxxxx';
process.env.VAPID_PRIVATE_KEY ??= 'test-private-key-not-real';
process.env.VAPID_SUBJECT ??= 'mailto:test@wirtschaft.local';

vi.mock('web-push', () => ({
  default: {
    setVapidDetails: vi.fn(),
    sendNotification: vi.fn(),
  },
}));

const webpush = (await import('web-push')).default;
const { db } = await import('../../../db/client.js');
const { users, pushSubscriptions } = await import('../../../db/schema.js');
const {
  sendPushToUser,
  sendPushToUsers,
  subscribePush,
  unsubscribePush,
  listPushStatus,
  togglePush,
  __resetVapidForTesting,
  configureVapid,
  PushTypes,
} = await import('../pushService.js');

const TEST_EMAIL = 'push-service-test@wirtschaft.local';

async function cleanup() {
  const rows = await db.select({ id: users.id }).from(users).where(eq(users.email, TEST_EMAIL));
  for (const u of rows) {
    await db.delete(pushSubscriptions).where(eq(pushSubscriptions.userId, u.id));
  }
  await db.delete(users).where(eq(users.email, TEST_EMAIL));
}

describe('pushService', () => {
  let userId: number;

  beforeEach(async () => {
    await cleanup();
    __resetVapidForTesting();
    vi.mocked(webpush.sendNotification).mockReset();
    vi.mocked(webpush.setVapidDetails).mockReset();

    const [user] = await db
      .insert(users)
      .values({ email: TEST_EMAIL, firstName: 'Push', lastName: 'Test' })
      .returning();
    userId = user!.id;
  });

  afterAll(async () => {
    await cleanup();
  });

  it('configureVapid sets details when keys present', () => {
    expect(configureVapid()).toBe(true);
    expect(webpush.setVapidDetails).toHaveBeenCalled();
  });

  it('sendPushToUser with 0 subscriptions returns zeros', async () => {
    const result = await sendPushToUser(userId, PushTypes.betaLaunch());
    expect(result).toEqual({ success: 0, failed: 0, errors: [] });
    expect(webpush.sendNotification).not.toHaveBeenCalled();
  });

  it('sendPushToUser with 1 subscription → 1 success', async () => {
    await subscribePush({
      userId,
      endpoint: 'https://fcm.googleapis.com/fcm/send/test-1',
      p256dh: 'p256dh-key',
      auth: 'auth-key',
    });
    vi.mocked(webpush.sendNotification).mockResolvedValue({ statusCode: 201 } as never);

    const result = await sendPushToUser(userId, {
      title: 'Hi',
      body: 'Test',
    });

    expect(result.success).toBe(1);
    expect(result.failed).toBe(0);
    expect(webpush.sendNotification).toHaveBeenCalledTimes(1);
  });

  it('sendPushToUser skips enabled=false subscriptions', async () => {
    await subscribePush({
      userId,
      endpoint: 'https://fcm.googleapis.com/fcm/send/test-disabled',
      p256dh: 'p256dh',
      auth: 'auth',
    });
    await togglePush(userId, false);

    const result = await sendPushToUser(userId, PushTypes.betaLaunch());
    expect(result.success).toBe(0);
    expect(webpush.sendNotification).not.toHaveBeenCalled();
  });

  it('sendPushToUser deletes subscription on 410 Gone', async () => {
    await subscribePush({
      userId,
      endpoint: 'https://fcm.googleapis.com/fcm/send/test-410',
      p256dh: 'p256dh',
      auth: 'auth',
    });
    const err = Object.assign(new Error('Gone'), { statusCode: 410 });
    vi.mocked(webpush.sendNotification).mockRejectedValue(err);

    const result = await sendPushToUser(userId, PushTypes.betaLaunch());
    expect(result.failed).toBe(1);

    const status = await listPushStatus(userId);
    expect(status.count).toBe(0);
  });

  it('sendPushToUser: mixed success/failure counts correctly', async () => {
    await subscribePush({
      userId,
      endpoint: 'https://fcm.googleapis.com/fcm/send/ok',
      p256dh: 'a',
      auth: 'b',
    });
    await subscribePush({
      userId,
      endpoint: 'https://fcm.googleapis.com/fcm/send/fail',
      p256dh: 'c',
      auth: 'd',
    });
    vi.mocked(webpush.sendNotification)
      .mockResolvedValueOnce({ statusCode: 201 } as never)
      .mockRejectedValueOnce(Object.assign(new Error('fail'), { statusCode: 500 }));

    const result = await sendPushToUser(userId, PushTypes.betaLaunch());
    expect(result.success).toBe(1);
    expect(result.failed).toBe(1);
  });

  it('sendPushToUsers aggregates results', async () => {
    const [user2] = await db
      .insert(users)
      .values({ email: 'push-service-test-2@wirtschaft.local', firstName: 'B' })
      .returning();
    await subscribePush({
      userId,
      endpoint: 'https://fcm.googleapis.com/fcm/send/u1',
      p256dh: 'a',
      auth: 'b',
    });
    await subscribePush({
      userId: user2!.id,
      endpoint: 'https://fcm.googleapis.com/fcm/send/u2',
      p256dh: 'c',
      auth: 'd',
    });
    vi.mocked(webpush.sendNotification).mockResolvedValue({ statusCode: 201 } as never);

    const result = await sendPushToUsers([userId, user2!.id], PushTypes.betaLaunch());
    expect(result.success).toBe(2);

    await db.delete(pushSubscriptions).where(eq(pushSubscriptions.userId, user2!.id));
    await db.delete(users).where(eq(users.id, user2!.id));
  });

  it('subscribe upserts by endpoint', async () => {
    const a = await subscribePush({
      userId,
      endpoint: 'https://fcm.googleapis.com/fcm/send/upsert',
      p256dh: 'old',
      auth: 'old',
    });
    const b = await subscribePush({
      userId,
      endpoint: 'https://fcm.googleapis.com/fcm/send/upsert',
      p256dh: 'new',
      auth: 'new',
    });
    expect(a.id).toBe(b.id);
    const status = await listPushStatus(userId);
    expect(status.count).toBe(1);
  });

  it('unsubscribePush removes own subscription', async () => {
    await subscribePush({
      userId,
      endpoint: 'https://fcm.googleapis.com/fcm/send/unsub',
      p256dh: 'a',
      auth: 'b',
    });
    const ok = await unsubscribePush(userId, 'https://fcm.googleapis.com/fcm/send/unsub');
    expect(ok).toBe(true);
    expect((await listPushStatus(userId)).count).toBe(0);
  });
});
