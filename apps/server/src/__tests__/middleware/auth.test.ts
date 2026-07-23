import { describe, it, expect, beforeAll } from 'vitest';
import express, { type Request, type Response } from 'express';
import request from 'supertest';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../../middleware/auth.js';
import { signAccessToken } from '../../lib/auth.js';

beforeAll(() => {
  process.env.JWT_SECRET ??= 'test-jwt-secret-must-be-at-least-32-chars-long-xx';
  process.env.JWT_REFRESH_SECRET ??= 'test-refresh-secret-must-be-at-least-32-chars-xx';
});

function buildTestApp() {
  const app = express();
  app.use(express.json());
  app.get('/protected', requireAuth(), (req: Request, res: Response) => {
    const user = (req as AuthenticatedRequest).user;
    res.json({ user });
  });
  app.get('/admin', requireAuth(), requireRole('ADMIN'), (req: Request, res: Response) => {
    res.json({ ok: true });
  });
  app.get('/producer', requireAuth(), requireRole(['PRODUCER', 'ADMIN']), (req: Request, res: Response) => {
    res.json({ ok: true });
  });
  return app;
}

describe('middleware.requireAuth', () => {
  it('rejects request without Authorization header', async () => {
    const app = buildTestApp();
    const res = await request(app).get('/protected');
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ error: { code: 'UNAUTHORIZED' } });
  });

  it('rejects request with non-Bearer scheme', async () => {
    const app = buildTestApp();
    const res = await request(app).get('/protected').set('Authorization', 'Basic xyz');
    expect(res.status).toBe(401);
  });

  it('rejects invalid token', async () => {
    const app = buildTestApp();
    const res = await request(app).get('/protected').set('Authorization', 'Bearer not.a.token');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('accepts valid token and attaches user to req', async () => {
    const app = buildTestApp();
    const token = signAccessToken({ sub: '42', role: 'CONSUMER', email: 'a@b.c' });
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.sub).toBe('42');
    expect(res.body.user.role).toBe('CONSUMER');
  });
});

describe('middleware.requireRole', () => {
  it('rejects when user is missing (requireAuth not called)', async () => {
    // Build app that ONLY uses requireRole (no requireAuth first)
    const app = express();
    app.use(express.json());
    app.get('/admin', requireRole('ADMIN'), (_req, res) => res.json({ ok: true }));
    const res = await request(app).get('/admin');
    expect(res.status).toBe(401);
  });

  it('rejects when user has wrong role', async () => {
    const app = buildTestApp();
    const token = signAccessToken({ sub: '1', role: 'CONSUMER', email: 'a@b.c' });
    const res = await request(app).get('/admin').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('accepts when user has required role', async () => {
    const app = buildTestApp();
    const token = signAccessToken({ sub: '1', role: 'ADMIN', email: 'a@b.c' });
    const res = await request(app).get('/admin').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });

  it('accepts when user has one of allowed roles', async () => {
    const app = buildTestApp();
    const token = signAccessToken({ sub: '1', role: 'PRODUCER', email: 'a@b.c' });
    const res = await request(app).get('/producer').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });

  it('rejects when user role is not in allowed list', async () => {
    const app = buildTestApp();
    const token = signAccessToken({ sub: '1', role: 'CONSUMER', email: 'a@b.c' });
    const res = await request(app).get('/producer').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });
});
