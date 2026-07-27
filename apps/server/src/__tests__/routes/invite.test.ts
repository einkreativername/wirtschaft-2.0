/**
 * Invite-Awards Route Test (Welle 8 Plan 03)
 */
import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { sql } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@localhost:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');

const app = createApp();

async function cleanup() {
  await db.execute(sql`
    DELETE FROM wirtschaft2.users WHERE email LIKE 'invite-test%';
  `);
}

describe('Invite-Awards (POST /auth/register with inviteCode)', () => {
  beforeEach(async () => { await cleanup(); });
  afterAll(async () => { await cleanup(); });

  it('register with valid inviteCode sets referredBy + 5€ credit for both', async () => {
    // Erst: User A registrieren (ohne invite) → bekommt referral_code
    const resA = await request(app)
      .post('/auth/register')
      .send({ email: 'invite-test-a@wirtschaft.local', password: 'Test1234!', firstName: 'A' });
    expect(resA.status).toBe(201);
    const codeA = resA.body.user.referralCode;
    expect(codeA).toBeDefined();
    expect(resA.body.user.inviteCreditsCents).toBe(0);

    // Dann: User B mit inviteCode A registrieren
    const resB = await request(app)
      .post('/auth/register')
      .send({ email: 'invite-test-b@wirtschaft.local', password: 'Test1234!', firstName: 'B', inviteCode: codeA });
    expect(resB.status).toBe(201);
    expect(resB.body.user.inviteCreditsCents).toBe(500); // 5€ bonus

    // User A sollte jetzt 5€ Credit haben
    const resA2 = await request(app)
      .post('/auth/login')
      .send({ email: 'invite-test-a@wirtschaft.local', password: 'Test1234!' });
    expect(resA2.status).toBe(200);
    // Login response doesn't include inviteCreditsCents — verify via /auth/me
    const token = resA2.body.accessToken;
    const meRes = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.inviteCreditsCents).toBe(500);
  });

  it('register with invalid inviteCode succeeds (no referredBy)', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'invite-test-invalid@wirtschaft.local', password: 'Test1234!', firstName: 'X', inviteCode: 'INVALID_CODE' });
    expect(res.status).toBe(201);
    expect(res.body.user.inviteCreditsCents).toBe(0);
  });

  it('register without inviteCode generates referralCode but no credit', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'invite-test-nocode@wirtschaft.local', password: 'Test1234!', firstName: 'Y' });
    expect(res.status).toBe(201);
    expect(res.body.user.referralCode).toBeDefined();
    expect(res.body.user.referralCode).toMatch(/^[A-Z2-9]{4}$/); // 4-char alphanumeric
    expect(res.body.user.inviteCreditsCents).toBe(0);
  });
});
