import { afterEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { createApp } from '../../app.js';
import { resolveTrustProxy } from '../../lib/trustProxy.js';
import { createRateLimiter } from '../../middleware/rate-limit.js';

const ORIGINAL = process.env.TRUST_PROXY;

afterEach(() => {
  if (ORIGINAL === undefined) delete process.env.TRUST_PROXY;
  else process.env.TRUST_PROXY = ORIGINAL;
  vi.unstubAllEnvs();
});

describe('resolveTrustProxy', () => {
  it('stays off by default and for false or 0', () => {
    expect(resolveTrustProxy({})).toBe(false);
    expect(resolveTrustProxy({ TRUST_PROXY: 'false' })).toBe(false);
    expect(resolveTrustProxy({ TRUST_PROXY: '0' })).toBe(false);
    expect(resolveTrustProxy({ TRUST_PROXY: 'yes' })).toBe(false);
  });

  it('accepts true and a hop count', () => {
    expect(resolveTrustProxy({ TRUST_PROXY: 'true' })).toBe(true);
    expect(resolveTrustProxy({ TRUST_PROXY: '1' })).toBe(1);
    expect(resolveTrustProxy({ TRUST_PROXY: '2' })).toBe(2);
  });

  it('applies the value on the express app', () => {
    delete process.env.TRUST_PROXY;
    expect(createApp().get('trust proxy')).toBe(false);

    process.env.TRUST_PROXY = '1';
    expect(createApp().get('trust proxy')).toBe(1);

    process.env.TRUST_PROXY = 'true';
    expect(createApp().get('trust proxy')).toBe(true);
  });

  it('rate-limits each forwarded client separately when one hop is trusted', async () => {
    vi.stubEnv('AUTH_RATE_LIMIT_DISABLED', '0');
    const app = express();
    app.set('trust proxy', resolveTrustProxy({ TRUST_PROXY: '1' }));
    app.use(createRateLimiter({ windowMs: 60_000, max: 1, forceMemory: true }));
    app.get('/test', (req, res) => {
      res.json({ ip: req.ip });
    });

    const first = await request(app).get('/test').set('X-Forwarded-For', '203.0.113.5');
    const other = await request(app).get('/test').set('X-Forwarded-For', '203.0.113.6');
    const again = await request(app).get('/test').set('X-Forwarded-For', '203.0.113.5');

    expect(first.status).toBe(200);
    expect(first.body.ip).toBe('203.0.113.5');
    expect(other.status).toBe(200);
    expect(other.body.ip).toBe('203.0.113.6');
    expect(again.status).toBe(429);
    expect(again.body.error.code).toBe('RATE_LIMITED');
  });
});
