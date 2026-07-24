import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL =
    'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { users, pushSubscriptions } = await import('../../db/schema.js');
const { signAccessToken } = await import('../../lib/auth.js');

const app = createApp();
const EMAIL_A = 'push-route-a@wirtschaft.local';
const EMAIL_B = 'push-route-b@wirtschaft.local';

async function cleanup() {
  for (const email of [EMAIL_A, EMAIL_B]) {
    const rows = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    for (const u of rows) {
      await db.delete(pushSubscriptions).where(eq(pushSubscriptions.userId, u.id));
    }
    await db.delete(users).where(eq(users.email, email));
  }
}

function tokenFor(user: { id: number; email: string; role?: string }) {
  return signAccessToken({
    sub: String(user.id),
    email: user.email,
    role: (user.role as 'CONSUMER') ?? 'CONSUMER',
  });
}

describe('Push routes', () => {
  let userA: { id: number; email: string };
  let userB: { id: number; email: string };
  let tokenA: string;
  let tokenB: string;

  beforeEach(async () => {
    await cleanup();
    const [a] = await db
      .insert(users)
      .values({ email: EMAIL_A, firstName: 'A', lastName: 'Push' })
      .returning();
    const [b] = await db
      .insert(users)
      .values({ email: EMAIL_B, firstName: 'B', lastName: 'Push' })
      .returning();
    userA = a!;
    userB = b!;
    tokenA = tokenFor(userA);
    tokenB = tokenFor(userB);
  });

  afterAll(async () => {
    await cleanup();
  });

  it('POST /push/subscribe requires auth', async () => {
    const res = await request(app).post('/push/subscribe').send({
      endpoint: 'https://fcm.googleapis.com/fcm/send/x',
      keys: { p256dh: 'a', auth: 'b' },
    });
    expect(res.status).toBe(401);
  });

  it('POST /push/subscribe creates subscription', async () => {
    const res = await request(app)
      .post('/push/subscribe')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        endpoint: 'https://fcm.googleapis.com/fcm/send/route-a',
        keys: { p256dh: 'p256', auth: 'auth' },
        userAgent: 'vitest',
      });
    expect(res.status).toBe(201);
    expect(res.body.subscribed).toBe(true);
  });

  it('POST /push/subscribe upserts same endpoint', async () => {
    const body = {
      endpoint: 'https://fcm.googleapis.com/fcm/send/upsert-route',
      keys: { p256dh: 'p1', auth: 'a1' },
    };
    await request(app).post('/push/subscribe').set('Authorization', `Bearer ${tokenA}`).send(body);
    const res = await request(app)
      .post('/push/subscribe')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...body, keys: { p256dh: 'p2', auth: 'a2' } });
    expect(res.status).toBe(201);

    const status = await request(app)
      .get('/push/status')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(status.body.count).toBe(1);
  });

  it('GET /push/status is IDOR-safe (only own devices)', async () => {
    await request(app)
      .post('/push/subscribe')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        endpoint: 'https://fcm.googleapis.com/fcm/send/a-only',
        keys: { p256dh: 'x', auth: 'y' },
      });
    await request(app)
      .post('/push/subscribe')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        endpoint: 'https://fcm.googleapis.com/fcm/send/b-only',
        keys: { p256dh: 'x', auth: 'y' },
      });

    const resA = await request(app).get('/push/status').set('Authorization', `Bearer ${tokenA}`);
    expect(resA.status).toBe(200);
    expect(resA.body.count).toBe(1);

    const resB = await request(app).get('/push/status').set('Authorization', `Bearer ${tokenB}`);
    expect(resB.body.count).toBe(1);
  });

  it('POST /push/unsubscribe removes own subscription', async () => {
    const endpoint = 'https://fcm.googleapis.com/fcm/send/unsub-route';
    await request(app)
      .post('/push/subscribe')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ endpoint, keys: { p256dh: 'x', auth: 'y' } });

    const res = await request(app)
      .post('/push/unsubscribe')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ endpoint });
    expect(res.status).toBe(200);
    expect(res.body.unsubscribed).toBe(true);
  });

  it('POST /push/unsubscribe foreign endpoint does not remove others', async () => {
    const endpoint = 'https://fcm.googleapis.com/fcm/send/b-private';
    await request(app)
      .post('/push/subscribe')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ endpoint, keys: { p256dh: 'x', auth: 'y' } });

    const res = await request(app)
      .post('/push/unsubscribe')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ endpoint });
    expect(res.status).toBe(200);
    expect(res.body.unsubscribed).toBe(false);

    const statusB = await request(app).get('/push/status').set('Authorization', `Bearer ${tokenB}`);
    expect(statusB.body.count).toBe(1);
  });

  it('PATCH /push/toggle disables subscriptions', async () => {
    await request(app)
      .post('/push/subscribe')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        endpoint: 'https://fcm.googleapis.com/fcm/send/toggle',
        keys: { p256dh: 'x', auth: 'y' },
      });

    const res = await request(app)
      .patch('/push/toggle')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ enabled: false });
    expect(res.status).toBe(200);
    expect(res.body.enabled).toBe(false);

    const status = await request(app).get('/push/status').set('Authorization', `Bearer ${tokenA}`);
    expect(status.body.enabled).toBe(false);
    expect(status.body.count).toBe(1);
  });
});
