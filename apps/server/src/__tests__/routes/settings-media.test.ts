import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL =
    'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const tmpUpload = await fs.mkdtemp(path.join(os.tmpdir(), 'wirtschaft-media-route-'));
process.env.UPLOAD_DIR = tmpUpload;

const { createApp } = await import('../../app.js');
const { db } = await import('../../db/client.js');
const { users, mediaAssets } = await import('../../db/schema.js');
const { signAccessToken } = await import('../../lib/auth.js');

const app = createApp();
const EMAIL = 'settings-media-admin@wirtschaft.local';
const PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

let adminToken: string;
let mediaId: number | null = null;

beforeAll(async () => {
  await db.delete(users).where(eq(users.email, EMAIL));
  const [admin] = await db
    .insert(users)
    .values({ email: EMAIL, role: 'ADMIN', firstName: 'A', onboarded: true })
    .returning();
  adminToken = signAccessToken({
    sub: String(admin!.id),
    email: admin!.email,
    role: 'ADMIN',
  });
});

afterAll(async () => {
  if (mediaId) {
    await db.delete(mediaAssets).where(eq(mediaAssets.id, mediaId));
  }
  await db.delete(users).where(eq(users.email, EMAIL));
  await fs.rm(tmpUpload, { recursive: true, force: true });
});

describe('Admin settings + media routes', () => {
  it('GET /admin/settings requires auth', async () => {
    const res = await request(app).get('/admin/settings');
    expect(res.status).toBe(401);
  });

  it('GET/PATCH /admin/settings as ADMIN', async () => {
    const get = await request(app)
      .get('/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(get.status).toBe(200);
    expect(get.body).toHaveProperty('maintenanceMode');

    const patch = await request(app)
      .patch('/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ betaSignupActive: true, welcomeMessage: 'Hallo Beta' });
    expect(patch.status).toBe(200);
    expect(patch.body.welcomeMessage).toBe('Hallo Beta');
  });

  it('GET /public/settings is open', async () => {
    const res = await request(app).get('/public/settings');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('betaSignupActive');
    expect(res.body).toHaveProperty('maintenanceMode');
  });

  it('POST /admin/media uploads base64 image', async () => {
    const res = await request(app)
      .post('/admin/media')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ filename: 'pixel.png', dataBase64: PNG_B64, bucket: 'admin-test' });
    expect(res.status).toBe(201);
    expect(res.body.media.id).toBeTypeOf('number');
    mediaId = res.body.media.id as number;

    const file = await request(app)
      .get(`/admin/media/${mediaId}/file`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toMatch(/image\//);
  });

  it('DELETE /admin/media soft-deletes', async () => {
    if (!mediaId) return;
    const res = await request(app)
      .delete(`/admin/media/${mediaId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(204);
  });
});
