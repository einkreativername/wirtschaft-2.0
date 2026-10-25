import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { createRateLimiter } from '../../middleware/rate-limit.js';

describe('createRateLimiter (auth route protection)', () => {
  beforeEach(() => {
    vi.stubEnv('AUTH_RATE_LIMIT_DISABLED', '0');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('allows requests under the limit', async () => {
    const app = express();
    app.use(createRateLimiter({ windowMs: 60_000, max: 3 }));
    app.post('/test', (_req, res) => res.json({ ok: true }));

    const res1 = await request(app).post('/test');
    const res2 = await request(app).post('/test');
    const res3 = await request(app).post('/test');

    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
    expect(res3.status).toBe(200);
  });

  it('blocks requests over the limit with 429', async () => {
    const app = express();
    app.use(createRateLimiter({ windowMs: 60_000, max: 2 }));
    app.post('/test', (_req, res) => res.json({ ok: true }));

    const r1 = await request(app).post('/test');
    const r2 = await request(app).post('/test');
    const blocked = await request(app).post('/test');

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
  });

  it('returns 429 with RATE_LIMITED error code', async () => {
    const app = express();
    app.use(createRateLimiter({ windowMs: 60_000, max: 1 }));
    app.post('/test', (_req, res) => res.json({ ok: true }));

    await request(app).post('/test');
    const blocked = await request(app).post('/test');

    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(blocked.body.error.message).toMatch(/too many/i);
  });
});
