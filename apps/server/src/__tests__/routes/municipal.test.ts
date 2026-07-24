import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL =
    'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { users } = await import('../../db/schema.js');
const { signAccessToken } = await import('../../lib/auth.js');

const app = createApp();
const EMAIL_M = 'municipal-dash@wirtschaft.local';
const EMAIL_C = 'consumer-dash@wirtschaft.local';

let municipalToken: string;
let consumerToken: string;

beforeAll(async () => {
  await db.delete(users).where(eq(users.email, EMAIL_M));
  await db.delete(users).where(eq(users.email, EMAIL_C));
  const [m] = await db
    .insert(users)
    .values({ email: EMAIL_M, role: 'MUNICIPAL', firstName: 'Mun', onboarded: true })
    .returning();
  const [c] = await db
    .insert(users)
    .values({ email: EMAIL_C, role: 'CONSUMER', firstName: 'Con', onboarded: true })
    .returning();
  municipalToken = signAccessToken({
    sub: String(m!.id),
    email: m!.email,
    role: 'MUNICIPAL',
  });
  consumerToken = signAccessToken({
    sub: String(c!.id),
    email: c!.email,
    role: 'CONSUMER',
  });
});

afterAll(async () => {
  await db.delete(users).where(eq(users.email, EMAIL_M));
  await db.delete(users).where(eq(users.email, EMAIL_C));
});

describe('Municipal routes', () => {
  it('requires auth', async () => {
    const res = await request(app).get('/municipal/dashboard');
    expect(res.status).toBe(401);
  });

  it('rejects CONSUMER with 403', async () => {
    const res = await request(app)
      .get('/municipal/dashboard')
      .set('Authorization', `Bearer ${consumerToken}`);
    expect(res.status).toBe(403);
  });

  it('returns dashboard for MUNICIPAL', async () => {
    const res = await request(app)
      .get('/municipal/dashboard?region=Berlin')
      .set('Authorization', `Bearer ${municipalToken}`);
    expect(res.status).toBe(200);
    expect(res.body.mock).toBe(true);
    expect(res.body.region).toBe('Berlin');
    expect(res.body.kpis).toBeDefined();
    expect(res.body.ordersTrend).toHaveLength(12);
  });
});
