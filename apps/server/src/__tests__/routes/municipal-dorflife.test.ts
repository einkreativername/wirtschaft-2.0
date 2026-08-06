/**
 * Municipal Dorflife-Endpoints Tests (Welle 10)
 *
 *   GET  /municipal/kpi
 *   POST /municipal/pilot
 *   GET  /municipal/pilot
 *   POST /municipal/pilot/:id/status
 *   POST /municipal/edge-nodes
 *   GET  /municipal/edge-nodes
 *   POST /municipal/edge-nodes/:id/heartbeat
 *   GET  /municipal/edge-nodes/report
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL =
    'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { users, pilotRegions, edgeNodes, municipalProfiles } = await import(
  '../../db/schema.js'
);
const { signAccessToken } = await import('../../lib/auth.js');

const app = createApp();
const EMAIL = 'dorflife-muni-routes@wirtschaft.local';
const EMAIL_C = 'dorflife-consumer-routes@wirtschaft.local';

let muniId: number;
let consumerId: number;
let muniToken: string;
let consumerToken: string;

beforeAll(async () => {
  // Setup
  await db.delete(users).where(eq(users.email, EMAIL));
  await db.delete(users).where(eq(users.email, EMAIL_C));
  const [m] = await db
    .insert(users)
    .values({ email: EMAIL, role: 'MUNICIPAL', firstName: 'DM', onboarded: true })
    .returning();
  const [c] = await db
    .insert(users)
    .values({ email: EMAIL_C, role: 'CONSUMER', firstName: 'DC', onboarded: true })
    .returning();
  muniId = m!.id;
  consumerId = c!.id;
  muniToken = signAccessToken({ sub: String(muniId), email: EMAIL, role: 'MUNICIPAL' });
  consumerToken = signAccessToken({
    sub: String(consumerId),
    email: EMAIL_C,
    role: 'CONSUMER',
  });
  await db
    .insert(municipalProfiles)
    .values({ userId: muniId, municipality: 'Testmuni' })
    .onConflictDoNothing();
});

beforeEach(async () => {
  // Vor jedem Test Pilot + Edges des Test-Users löschen
  const [u] = await db.select().from(users).where(eq(users.email, EMAIL)).limit(1);
  if (u) {
    const pilots = await db
      .select()
      .from(pilotRegions)
      .where(eq(pilotRegions.municipalUserId, u.id));
    for (const p of pilots) {
      await db.delete(edgeNodes).where(eq(edgeNodes.pilotRegionId, p.id));
    }
    for (const p of pilots) {
      await db.delete(pilotRegions).where(eq(pilotRegions.id, p.id));
    }
  }
});

afterAll(async () => {
  const [u] = await db.select().from(users).where(eq(users.email, EMAIL)).limit(1);
  if (u) {
    const pilots = await db
      .select()
      .from(pilotRegions)
      .where(eq(pilotRegions.municipalUserId, u.id));
    for (const p of pilots) {
      await db.delete(edgeNodes).where(eq(edgeNodes.pilotRegionId, p.id));
      await db.delete(pilotRegions).where(eq(pilotRegions.id, p.id));
    }
  }
  await db.delete(municipalProfiles).where(eq(municipalProfiles.userId, muniId));
  await db.delete(users).where(eq(users.id, muniId));
  await db.delete(users).where(eq(users.id, consumerId));
});

describe('Pilot Region endpoints', () => {
  it('POST /municipal/pilot creates a pilot in PENDING', async () => {
    const res = await request(app)
      .post('/municipal/pilot')
      .set('Authorization', `Bearer ${muniToken}`)
      .send({
        name: 'Testdorf',
        slug: `testdorf-${Date.now()}`,
        state: 'BW',
        population: 1000,
      });
    expect(res.status).toBe(201);
    expect(res.body.pilot.status).toBe('PENDING');
    expect(res.body.pilot.dataResidency).toBe(true);
  });

  it('POST /municipal/pilot rejects invalid slug', async () => {
    const res = await request(app)
      .post('/municipal/pilot')
      .set('Authorization', `Bearer ${muniToken}`)
      .send({ name: 'X', slug: 'INVALID UPPERCASE' });
    expect(res.status).toBe(400);
  });

  it('POST /municipal/pilot rejects CONSUMER (403)', async () => {
    const res = await request(app)
      .post('/municipal/pilot')
      .set('Authorization', `Bearer ${consumerToken}`)
      .send({ name: 'X', slug: 'x-test' });
    expect(res.status).toBe(403);
  });

  it('GET /municipal/pilot returns the owned pilot', async () => {
    const slug = `get-pilot-${Date.now()}`;
    await request(app)
      .post('/municipal/pilot')
      .set('Authorization', `Bearer ${muniToken}`)
      .send({ name: 'GetPilot', slug });
    const res = await request(app)
      .get('/municipal/pilot')
      .set('Authorization', `Bearer ${muniToken}`);
    expect(res.status).toBe(200);
    expect(res.body.pilot?.slug).toBe(slug);
  });

  it('POST /municipal/pilot/:id/status walks the workflow', async () => {
    const slug = `wf-${Date.now()}`;
    const create = await request(app)
      .post('/municipal/pilot')
      .set('Authorization', `Bearer ${muniToken}`)
      .send({ name: 'Workflow', slug });
    const id = create.body.pilot.id;
    const approved = await request(app)
      .post(`/municipal/pilot/${id}/status`)
      .set('Authorization', `Bearer ${muniToken}`)
      .send({ to: 'APPROVED' });
    expect(approved.body.pilot.status).toBe('APPROVED');
    const active = await request(app)
      .post(`/municipal/pilot/${id}/status`)
      .set('Authorization', `Bearer ${muniToken}`)
      .send({ to: 'ACTIVE' });
    expect(active.body.pilot.status).toBe('ACTIVE');
  });

  it('rejects invalid status transition', async () => {
    const slug = `bad-${Date.now()}`;
    const create = await request(app)
      .post('/municipal/pilot')
      .set('Authorization', `Bearer ${muniToken}`)
      .send({ name: 'Bad', slug });
    const id = create.body.pilot.id;
    const res = await request(app)
      .post(`/municipal/pilot/${id}/status`)
      .set('Authorization', `Bearer ${muniToken}`)
      .send({ to: 'ACTIVE' });
    expect(res.status).toBe(400);
  });
});

describe('Edge Node endpoints', () => {
  let pilotIdLocal: number;
  beforeEach(async () => {
    const create = await request(app)
      .post('/municipal/pilot')
      .set('Authorization', `Bearer ${muniToken}`)
      .send({ name: 'EdgeTest', slug: `edge-${Date.now()}` });
    pilotIdLocal = create.body.pilot.id;
  });

  it('POST /municipal/edge-nodes creates a node', async () => {
    const res = await request(app)
      .post('/municipal/edge-nodes')
      .set('Authorization', `Bearer ${muniToken}`)
      .send({
        pilotRegionId: pilotIdLocal,
        name: 'Rathaus',
        nodeType: 'MUNICIPAL',
        hardwareId: 'AA:BB:CC:DD:EE:FF',
        ipAddress: '192.168.0.10',
      });
    expect(res.status).toBe(201);
    expect(res.body.node.nodeType).toBe('MUNICIPAL');
    expect(res.body.node.isActive).toBe(true);
  });

  it('POST /municipal/edge-nodes rejects bad nodeType', async () => {
    const res = await request(app)
      .post('/municipal/edge-nodes')
      .set('Authorization', `Bearer ${muniToken}`)
      .send({ pilotRegionId: pilotIdLocal, name: 'Bad', nodeType: 'NOT_A_TYPE' });
    expect(res.status).toBe(400);
  });

  it('GET /municipal/edge-nodes lists nodes for pilot', async () => {
    const create = await request(app)
      .post('/municipal/edge-nodes')
      .set('Authorization', `Bearer ${muniToken}`)
      .send({ pilotRegionId: pilotIdLocal, name: 'A-Node', nodeType: 'LEAF' });
    expect(create.status).toBe(201);
    const res = await request(app)
      .get(`/municipal/edge-nodes?pilotRegionId=${pilotIdLocal}`)
      .set('Authorization', `Bearer ${muniToken}`);
    expect(res.status).toBe(200);
    // Route is matched by edgeNodesMunicipalRouter (Welle 11 #11-1) — returns {items, summary}
    expect(res.body.items?.length).toBeGreaterThanOrEqual(1);
  });

  it('POST /municipal/edge-nodes/:id/heartbeat sets status OK', async () => {
    const create = await request(app)
      .post('/municipal/edge-nodes')
      .set('Authorization', `Bearer ${muniToken}`)
      .send({ pilotRegionId: pilotIdLocal, name: 'HB', nodeType: 'LEAF' });
    const id = create.body.node.id;
    const res = await request(app)
      .post(`/municipal/edge-nodes/${id}/heartbeat`)
      .set('Authorization', `Bearer ${muniToken}`)
      .send({ status: 'OK' });
    expect(res.status).toBe(200);
    expect(res.body.node.lastHeartbeatStatus).toBe('OK');
  });

  it('GET /municipal/edge-nodes/report returns counts', async () => {
    const res = await request(app)
      .get(`/municipal/edge-nodes/report?pilotRegionId=${pilotIdLocal}`)
      .set('Authorization', `Bearer ${muniToken}`);
    expect(res.status).toBe(200);
    expect(res.body.report).toHaveProperty('total');
    expect(res.body.report).toHaveProperty('online');
  });

  it('GET /municipal/kpi returns null when no pilot', async () => {
    // Hier überschreiben wir das beforeEach-Pilot
    const [u] = await db.select().from(users).where(eq(users.email, EMAIL)).limit(1);
    if (u) {
      const pilots = await db
        .select()
        .from(pilotRegions)
        .where(eq(pilotRegions.municipalUserId, u.id));
      for (const p of pilots) {
        await db.delete(edgeNodes).where(eq(edgeNodes.pilotRegionId, p.id));
        await db.delete(pilotRegions).where(eq(pilotRegions.id, p.id));
      }
    }
    const res = await request(app)
      .get('/municipal/kpi')
      .set('Authorization', `Bearer ${muniToken}`);
    expect(res.status).toBe(200);
    expect(res.body.kpi).toBeNull();
  });
});
