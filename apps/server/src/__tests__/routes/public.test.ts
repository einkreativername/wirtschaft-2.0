import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { like } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL =
    'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { betaSignups } = await import('../../db/schema.js');

const app = createApp();

afterAll(async () => {
  await db.delete(betaSignups).where(like(betaSignups.email, '%public-test%'));
});

describe('Public routes', () => {
  it('POST /public/beta-signup creates lead', async () => {
    const res = await request(app).post('/public/beta-signup').send({
      email: 'public-test@wirtschaft.local',
      name: 'Test',
      roleInterest: 'PRODUCER',
    });
    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.id).toBeTypeOf('number');
  });

  it('POST /public/beta-signup validates email', async () => {
    const res = await request(app).post('/public/beta-signup').send({ email: 'not-an-email' });
    expect(res.status).toBe(400);
  });

  it('GET /public/status returns checks', async () => {
    const res = await request(app).get('/public/status');
    expect([200, 503]).toContain(res.status);
    expect(res.body.service).toBe('wirtschaft-server');
    expect(res.body.checks).toBeDefined();
  });
});
