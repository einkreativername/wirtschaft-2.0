/**
 * Edge-Node-Municipal AuthZ Test (Welle 12 #W12-4)
 *
 * Bug B-5: PRODUCER bekam 200 auf /municipal/edge-nodes.
 * Fix: requireRole(['MUNICIPAL', 'ADMIN']) hinzugefügt.
 *
 * Dieser Test verifiziert:
 * 1. PRODUCER → 403
 * 2. CONSUMER → 403
 * 3. Unauthenticated → 401
 * 4. MUNICIPAL → 200 (oder leere Liste, da keine Pilot-Region)
 * 5. ADMIN → 200 (oder leere Liste)
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { eq, sql } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL =
    'postgres://wirtschaft:wirtschaft@127.0.0.1:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { users } = await import('../../db/schema.js');
const { signAccessToken } = await import('../../lib/auth.js');

const app = createApp();

const PREFIX = 'edge-authz-';
const EMAIL_PRODUCER = `${PREFIX}producer@wirtschaft.local`;
const EMAIL_CONSUMER = `${PREFIX}consumer@wirtschaft.local`;
const EMAIL_MUNICIPAL = `${PREFIX}municipal@wirtschaft.local`;
const EMAIL_ADMIN = `${PREFIX}admin@wirtschaft.local`;

let producerToken: string;
let consumerToken: string;
let municipalToken: string;
let adminToken: string;

beforeAll(async () => {
  // Cleanup
  await db.delete(users).where(eq(users.email, EMAIL_PRODUCER));
  await db.delete(users).where(eq(users.email, EMAIL_CONSUMER));
  await db.delete(users).where(eq(users.email, EMAIL_MUNICIPAL));
  await db.delete(users).where(eq(users.email, EMAIL_ADMIN));

  const [producer] = await db
    .insert(users)
    .values({ email: EMAIL_PRODUCER, role: 'PRODUCER', firstName: 'P', onboarded: true })
    .returning();
  const [consumer] = await db
    .insert(users)
    .values({ email: EMAIL_CONSUMER, role: 'CONSUMER', firstName: 'C', onboarded: true })
    .returning();
  const [muni] = await db
    .insert(users)
    .values({ email: EMAIL_MUNICIPAL, role: 'MUNICIPAL', firstName: 'M', onboarded: true })
    .returning();
  const [admin] = await db
    .insert(users)
    .values({ email: EMAIL_ADMIN, role: 'ADMIN', firstName: 'A', onboarded: true })
    .returning();

  producerToken = signAccessToken({ sub: String(producer!.id), email: producer!.email, role: 'PRODUCER' });
  consumerToken = signAccessToken({ sub: String(consumer!.id), email: consumer!.email, role: 'CONSUMER' });
  municipalToken = signAccessToken({ sub: String(muni!.id), email: muni!.email, role: 'MUNICIPAL' });
  adminToken = signAccessToken({ sub: String(admin!.id), email: admin!.email, role: 'ADMIN' });
});

afterAll(async () => {
  // Welle 12 #W12-13 Fix: Hard-Delete via raw SQL, weil db.delete() in Drizzle
  // mit deleted_at-Spalte ein Soft-Delete macht (setzt deleted_at). Test-User
  // wären danach nicht mehr login-fähig.
  await db.execute(sql`DELETE FROM wirtschaft2.users WHERE email IN (${EMAIL_PRODUCER}, ${EMAIL_CONSUMER}, ${EMAIL_MUNICIPAL}, ${EMAIL_ADMIN})`);
});

describe('GET /municipal/edge-nodes — AuthZ (Welle 12 #W12-4)', () => {
  it('rejects PRODUCER with 403 (regression: was 200 before fix)', async () => {
    const res = await request(app)
      .get('/municipal/edge-nodes')
      .set('Authorization', `Bearer ${producerToken}`);
    expect(res.status).toBe(403);
  });

  it('rejects CONSUMER with 403', async () => {
    const res = await request(app)
      .get('/municipal/edge-nodes')
      .set('Authorization', `Bearer ${consumerToken}`);
    expect(res.status).toBe(403);
  });

  it('rejects unauthenticated with 401', async () => {
    const res = await request(app).get('/municipal/edge-nodes');
    expect(res.status).toBe(401);
  });

  it('allows MUNICIPAL (returns empty list since no pilot region)', async () => {
    const res = await request(app)
      .get('/municipal/edge-nodes')
      .set('Authorization', `Bearer ${municipalToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('items');
    expect(res.body).toHaveProperty('summary');
  });

  it('allows ADMIN', async () => {
    const res = await request(app)
      .get('/municipal/edge-nodes')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('items');
  });
});
