import { describe, it, expect, afterAll } from 'vitest';
import IORedis from 'ioredis';

if (!process.env.REDIS_URL) {
  process.env.REDIS_URL = 'redis://192.168.1.154:6379';
}

const { createCache } = await import('../../lib/cache.js');

afterAll(async () => {
  // Cleanup: alle Test-Keys löschen
  const client = new IORedis(process.env.REDIS_URL!);
  await client.flushall();
  await client.quit();
});

describe('cache.set + get', () => {
  it('stores and retrieves a value', async () => {
    const cache = createCache({ key: 'test-set-get', ttl: 10 });
    await cache.set({ foo: 'bar', n: 42 });
    const value = await cache.get();
    expect(value).toEqual({ foo: 'bar', n: 42 });
  });

  it('returns null for missing key', async () => {
    const cache = createCache({ key: `test-missing-${Date.now()}`, ttl: 10 });
    const value = await cache.get();
    expect(value).toBeNull();
  });
});

describe('cache.invalidate', () => {
  it('clears the value', async () => {
    const key = `test-invalidate-${Date.now()}`;
    const cache = createCache({ key, ttl: 10 });
    await cache.set(42);
    expect(await cache.get()).toBe(42);
    await cache.invalidate();
    expect(await cache.get()).toBeNull();
  });
});

describe('cache.isolation', () => {
  it('different keys are isolated', async () => {
    const ts = Date.now();
    const a = createCache({ key: `iso-a-${ts}`, ttl: 10 });
    const b = createCache({ key: `iso-b-${ts}`, ttl: 10 });
    await a.set('value-A');
    await b.set('value-B');
    expect(await a.get()).toBe('value-A');
    expect(await b.get()).toBe('value-B');
  });
});
