# Welle 1 Plan 06: Bucket 04 — Cache (Redis + PubSub)

> **Status:** Draft
> **Repo:** wirtschaft-server
> **Quelle:** `lexiclaw/docs/digitaldorf-transfer/04-cache/`
> **Geschätzter Aufwand:** 0.5 Tage

## Goal

Generischer Cache mit Redis-PubSub-Invalidation für Cross-Server-Setup. Pattern für langsam ändernde Daten (User-Settings, App-Config).

## Task 1: pubsub-cache.ts

**File:** `src/lib/cache.ts`

```typescript
import IORedis, { type Redis } from 'ioredis';

const REDIS_URL = process.env.REDIS_URL;
if (!REDIS_URL) throw new Error('REDIS_URL required');

const INVALIDATION_CHANNEL = 'wirtschaft:cache:invalidate';

let cacheClient: Redis | null = null;
let subscriberClient: Redis | null = null;

function getClient(): Redis {
  if (!cacheClient) {
    cacheClient = new IORedis(REDIS_URL!, {
      maxRetriesPerRequest: 3,
    });
  }
  return cacheClient;
}

function getSubscriber(): Redis {
  if (!subscriberClient) {
    subscriberClient = new IORedis(REDIS_URL!, {
      maxRetriesPerRequest: null,
    });
  }
  return subscriberClient;
}

export interface CacheOptions {
  ttl?: number; // seconds
  key: string;
}

/**
 * Cache-Factory: gibt get/set/invalidate mit PubSub-Invalidation zurück.
 */
export function createCache<T = unknown>(options: CacheOptions) {
  const { ttl = 300, key } = options;
  const fullKey = `cache:${key}`;

  const subscriber = getSubscriber();
  subscriber.subscribe(INVALIDATION_CHANNEL);
  subscriber.on('message', (channel, message) => {
    if (channel === INVALIDATION_CHANNEL && message === fullKey) {
      memoryCache.delete(fullKey);
    }
  });

  const memoryCache = new Map<string, { value: T; expires: number }>();

  return {
    async get(): Promise<T | null> {
      const mem = memoryCache.get(fullKey);
      if (mem && mem.expires > Date.now()) return mem.value;
      const raw = await getClient().get(fullKey);
      if (!raw) return null;
      const value = JSON.parse(raw) as T;
      memoryCache.set(fullKey, { value, expires: Date.now() + (ttl * 1000) / 2 });
      return value;
    },

    async set(value: T): Promise<void> {
      const serialized = JSON.stringify(value);
      await getClient().set(fullKey, serialized, 'EX', ttl);
      memoryCache.set(fullKey, { value, expires: Date.now() + (ttl * 1000) / 2 });
    },

    async invalidate(): Promise<void> {
      await getClient().del(fullKey);
      memoryCache.delete(fullKey);
      await getClient().publish(INVALIDATION_CHANNEL, fullKey);
    },
  };
}
```

**Test:** `src/__tests__/lib/cache.test.ts`

```typescript
import { describe, it, expect, afterAll } from 'vitest';
import { createCache } from '../cache';

afterAll(async () => {
  // Cleanup
  const { default: IORedis } = await import('ioredis');
  const client = new IORedis(process.env.REDIS_URL!);
  await client.flushall();
  await client.quit();
});

describe('cache', () => {
  it('set + get', async () => {
    const cache = createCache({ key: 'test-1', ttl: 10 });
    await cache.set({ foo: 'bar' });
    const value = await cache.get();
    expect(value).toEqual({ foo: 'bar' });
  });

  it('invalidate clears value', async () => {
    const cache = createCache({ key: 'test-2', ttl: 10 });
    await cache.set(42);
    await cache.invalidate();
    const value = await cache.get();
    expect(value).toBeNull();
  });

  it('different keys are isolated', async () => {
    const a = createCache({ key: 'a', ttl: 10 });
    const b = createCache({ key: 'b', ttl: 10 });
    await a.set('A');
    await b.set('B');
    expect(await a.get()).toBe('A');
    expect(await b.get()).toBe('B');
  });
});
```

**Commit:** `feat(cache): pubsub-based cache with cross-server invalidation`

## Verification Checklist

- [ ] Tests PASSED
- [ ] PubSub-Invalidation funktioniert (Test: 2 Cache-Instanzen, invalidate → beide sehen nicht)
- [ ] TTL wird respektiert
- [ ] Coverage ≥ 80%
