import { describe, it, expect, afterAll, afterEach, beforeEach, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { RedisRateLimitStore } from '../../middleware/redis-rate-limit-store.js';
import { createRateLimiter } from '../../middleware/rate-limit.js';
import { getRedisClient, __resetRedisForTesting } from '../../lib/redis.js';

const PREFIX = `rl:test:${Date.now()}:`;

describe('RedisRateLimitStore', () => {
  const store = new RedisRateLimitStore({ prefix: PREFIX });

  beforeEach(async () => {
    store.init({ windowMs: 60_000 } as Parameters<RedisRateLimitStore['init']>[0]);
    // clean any leftover keys for this prefix
    const redis = getRedisClient();
    const keys = await redis.keys(`${PREFIX}*`);
    if (keys.length > 0) await redis.del(...keys);
  });

  afterAll(async () => {
    const redis = getRedisClient();
    const keys = await redis.keys(`${PREFIX}*`);
    if (keys.length > 0) await redis.del(...keys);
    await __resetRedisForTesting();
  });

  it('increments hit counter and returns totalHits', async () => {
    const r1 = await store.increment('client-a');
    const r2 = await store.increment('client-a');
    expect(r1.totalHits).toBe(1);
    expect(r2.totalHits).toBe(2);
    expect(r2.resetTime).toBeInstanceOf(Date);
  });

  it('get returns current hits', async () => {
    await store.increment('client-b');
    await store.increment('client-b');
    const info = await store.get('client-b');
    expect(info?.totalHits).toBe(2);
  });

  it('resetKey clears the counter', async () => {
    await store.increment('client-c');
    await store.resetKey('client-c');
    expect(await store.get('client-c')).toBeUndefined();
  });

  it('decrement reduces hits', async () => {
    await store.increment('client-d');
    await store.increment('client-d');
    await store.decrement('client-d');
    const info = await store.get('client-d');
    expect(info?.totalHits).toBe(1);
  });

  it('isolates keys from different clients', async () => {
    await store.increment('iso-1');
    await store.increment('iso-2');
    await store.increment('iso-2');
    expect((await store.get('iso-1'))?.totalHits).toBe(1);
    expect((await store.get('iso-2'))?.totalHits).toBe(2);
  });
});

describe('createRateLimiter with forceMemory (test default path)', () => {
  beforeEach(() => {
    vi.stubEnv('AUTH_RATE_LIMIT_DISABLED', '0');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('still blocks over-limit requests with MemoryStore', async () => {
    const app = express();
    app.use(createRateLimiter({ windowMs: 60_000, max: 1, forceMemory: true }));
    app.post('/test', (_req, res) => res.json({ ok: true }));

    const ok = await request(app).post('/test');
    const blocked = await request(app).post('/test');

    expect(ok.status).toBe(200);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
  });
});
