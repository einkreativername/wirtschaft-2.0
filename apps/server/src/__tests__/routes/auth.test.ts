import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { users, refreshTokens } = await import('../../db/schema.js');

const app = createApp();

// Cleanup before/after
async function cleanupTestUsers() {
  await db.delete(refreshTokens);
  await db.delete(users).where(eq(users.email, 'authtest@example.com'));
}

describe('POST /auth/register', () => {
  beforeEach(async () => {
    await cleanupTestUsers();
  });

  afterAll(async () => {
    await cleanupTestUsers();
  });

  it('registers a new user and returns access-token + cookie', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({
        email: 'authtest@example.com',
        password: 'securePass123!',
        firstName: 'Auth',
        lastName: 'Test',
      });

    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user.email).toBe('authtest@example.com');
    expect(res.body.user.role).toBe('CONSUMER');
    expect(res.headers['set-cookie']).toBeDefined();
    expect(res.headers['set-cookie'][0]).toMatch(/refresh_token=/);
  });

  it('rejects duplicate email with 409', async () => {
    // First registration
    await request(app).post('/auth/register').send({
      email: 'authtest@example.com',
      password: 'firstPass123!',
      firstName: 'A',
      lastName: 'B',
    });
    // Second attempt
    const res = await request(app).post('/auth/register').send({
      email: 'authtest@example.com',
      password: 'secondPass456!',
      firstName: 'C',
      lastName: 'D',
    });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('rejects invalid email with 400', async () => {
    const res = await request(app).post('/auth/register').send({
      email: 'not-an-email',
      password: 'securePass123!',
      firstName: 'A',
      lastName: 'B',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
  });

  it('rejects short password with 400', async () => {
    const res = await request(app).post('/auth/register').send({
      email: 'authtest@example.com',
      password: 'short',
      firstName: 'A',
      lastName: 'B',
    });
    expect(res.status).toBe(400);
  });
});

describe('POST /auth/login', () => {
  beforeEach(async () => {
    await cleanupTestUsers();
    await request(app).post('/auth/register').send({
      email: 'authtest@example.com',
      password: 'loginPass123!',
      firstName: 'Auth',
      lastName: 'Test',
    });
  });

  afterAll(async () => {
    await cleanupTestUsers();
  });

  it('logs in with correct credentials', async () => {
    const res = await request(app).post('/auth/login').send({
      email: 'authtest@example.com',
      password: 'loginPass123!',
    });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user.email).toBe('authtest@example.com');
  });

  it('rejects wrong password with 401', async () => {
    const res = await request(app).post('/auth/login').send({
      email: 'authtest@example.com',
      password: 'wrongPassword',
    });
    expect(res.status).toBe(401);
  });

  it('rejects unknown email with 401', async () => {
    const res = await request(app).post('/auth/login').send({
      email: 'nobody@example.com',
      password: 'whatever',
    });
    expect(res.status).toBe(401);
  });
});

describe('GET /auth/me', () => {
  beforeEach(async () => {
    await cleanupTestUsers();
    await request(app).post('/auth/register').send({
      email: 'authtest@example.com',
      password: 'mePass123!',
      firstName: 'Auth',
      lastName: 'Test',
    });
  });

  afterAll(async () => {
    await cleanupTestUsers();
  });

  it('returns user info with valid token', async () => {
    // Login to get token
    const login = await request(app).post('/auth/login').send({
      email: 'authtest@example.com',
      password: 'mePass123!',
    });
    const token = login.body.accessToken;

    const res = await request(app).get('/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('authtest@example.com');
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/auth/me');
    expect(res.status).toBe(401);
  });
});
