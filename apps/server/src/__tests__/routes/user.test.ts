import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { users, refreshTokens, producerProfiles } = await import('../../db/schema.js');
const { signAccessToken } = await import('../../lib/auth.js');

const app = createApp();

async function cleanupTestUsers() {
  await db.delete(refreshTokens);
  await db.delete(producerProfiles).where(eq(producerProfiles.userId, 999101));
  await db.delete(producerProfiles).where(eq(producerProfiles.userId, 999102));
  await db.delete(users).where(eq(users.id, 999101));
  await db.delete(users).where(eq(users.id, 999102));
}

describe('GET /users/me', () => {
  beforeEach(async () => {
    await cleanupTestUsers();
    await db.insert(users).values({
      id: 999101,
      email: 'route-me@wirtschaft.local',
      firstName: 'Me',
      lastName: 'User',
    });
  });

  afterAll(async () => {
    await cleanupTestUsers();
  });

  it('returns own user info with valid token', async () => {
    const token = signAccessToken({ sub: '999101', role: 'CONSUMER', email: 'route-me@wirtschaft.local' });
    const res = await request(app).get('/users/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('route-me@wirtschaft.local');
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/users/me');
    expect(res.status).toBe(401);
  });
});

describe('GET /users/:id (IDOR-protected)', () => {
  beforeEach(async () => {
    await cleanupTestUsers();
    await db.insert(users).values({ id: 999101, email: 'route-idor1@wirtschaft.local' });
    await db.insert(users).values({ id: 999102, email: 'route-idor2@wirtschaft.local' });
  });

  afterAll(async () => {
    await cleanupTestUsers();
  });

  it('allows fetching own user', async () => {
    const token = signAccessToken({ sub: '999101', role: 'CONSUMER', email: 'route-idor1@wirtschaft.local' });
    const res = await request(app).get('/users/999101').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });

  it('rejects fetching other user (IDOR)', async () => {
    const token = signAccessToken({ sub: '999101', role: 'CONSUMER', email: 'route-idor1@wirtschaft.local' });
    const res = await request(app).get('/users/999102').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404); // 404 statt 403 (kein Existence-Leak)
  });

  it('allows ADMIN to fetch any user', async () => {
    const token = signAccessToken({ sub: '999101', role: 'ADMIN', email: 'route-idor1@wirtschaft.local' });
    const res = await request(app).get('/users/999102').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('route-idor2@wirtschaft.local');
  });
});

describe('PATCH /users/me', () => {
  beforeEach(async () => {
    await cleanupTestUsers();
    await db.insert(users).values({
      id: 999101,
      email: 'route-patch@wirtschaft.local',
      firstName: 'Old',
      lastName: 'Name',
    });
  });

  afterAll(async () => {
    await cleanupTestUsers();
  });

  it('updates own profile', async () => {
    const token = signAccessToken({ sub: '999101', role: 'CONSUMER', email: 'route-patch@wirtschaft.local' });
    const res = await request(app)
      .patch('/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ firstName: 'New', lastName: 'Name', language: 'en' });
    expect(res.status).toBe(200);
    expect(res.body.user.firstName).toBe('New');
    expect(res.body.user.language).toBe('en');
  });

  it('updates bio field (Welle 7 Plan 01)', async () => {
    const token = signAccessToken({ sub: '999101', role: 'CONSUMER', email: 'route-patch@wirtschaft.local' });
    const res = await request(app)
      .patch('/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ bio: 'Ich bin ein Test-User aus Konstanz.' });
    expect(res.status).toBe(200);
    expect(res.body.user.bio).toBe('Ich bin ein Test-User aus Konstanz.');
  });

  it('rejects invalid language with 400', async () => {
    const token = signAccessToken({ sub: '999101', role: 'CONSUMER', email: 'route-patch@wirtschaft.local' });
    const res = await request(app)
      .patch('/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ language: 'fr' });
    expect(res.status).toBe(400);
  });
});

describe('GET /users/:id/producer', () => {
  beforeEach(async () => {
    await cleanupTestUsers();
    await db.insert(users).values({ id: 999101, email: 'producer-route@wirtschaft.local' });
    await db.insert(producerProfiles).values({
      userId: 999101,
      businessName: 'Hof Test',
    });
  });

  afterAll(async () => {
    await cleanupTestUsers();
  });

  it('returns own producer-profile', async () => {
    const token = signAccessToken({ sub: '999101', role: 'PRODUCER', email: 'producer-route@wirtschaft.local' });
    const res = await request(app).get('/users/999101/producer').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.profile.businessName).toBe('Hof Test');
  });

  it('rejects other user fetching profile (IDOR)', async () => {
    const token = signAccessToken({ sub: '999102', role: 'PRODUCER', email: 'other@wirtschaft.local' });
    const res = await request(app).get('/users/999101/producer').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });
});
