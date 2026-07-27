import IORedis, { type Redis } from 'ioredis';

const REDIS_URL = process.env.REDIS_URL;
if (!REDIS_URL) {
  throw new Error('REDIS_URL env var is required');
}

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
    // Subscriber braucht maxRetriesPerRequest: null
    subscriberClient = new IORedis(REDIS_URL!, {
      maxRetriesPerRequest: null,
    });
  }
  return subscriberClient;
}

export interface CacheOptions {
  ttl?: number; // seconds (default 300 = 5 min)
  key: string;
}

interface CacheEntry<T> {
  value: T;
  expires: number;
}

/**
 * Cache-Factory: gibt get/set/invalidate mit PubSub-Invalidation zurück.
 *
 * Pattern für langsam ändernde Daten (User-Settings, App-Config).
 * Cross-Server-Invalidation via Redis-PubSub.
 *
 * Usage:
 *   const userCache = createCache<MyType>({ key: 'user:42:settings', ttl: 600 });
 *   const value = await userCache.get();
 *   if (!value) {
 *     const fresh = await userService.getSettings(42);
 *     await userCache.set(fresh);
 *   }
 */
export function createCache<T = unknown>(options: CacheOptions) {
  const { ttl = 300, key } = options;
  const fullKey = `cache:${key}`;

  // In-Memory-Cache (L1), Redis = L2
  const memoryCache = new Map<string, CacheEntry<T>>();

  // Subscriber: bei Invalidation → L1 löschen
  const subscriber = getSubscriber();
  subscriber.subscribe(INVALIDATION_CHANNEL);
  subscriber.on('message', (channel, message) => {
    if (channel === INVALIDATION_CHANNEL && message === fullKey) {
      memoryCache.delete(fullKey);
    }
  });

  return {
    async get(): Promise<T | null> {
      // L1-Cache (Memory)
      const mem = memoryCache.get(fullKey);
      if (mem && mem.expires > Date.now()) {
        return mem.value;
      }
      // L2-Cache (Redis)
      const raw = await getClient().get(fullKey);
      if (!raw) return null;
      try {
        const value = JSON.parse(raw) as T;
        // L1: half of TTL (vermeidet stale Memory)
        memoryCache.set(fullKey, { value, expires: Date.now() + (ttl * 1000) / 2 });
        return value;
      } catch {
        return null;
      }
    },

    async set(value: T): Promise<void> {
      const serialized = JSON.stringify(value);
      await getClient().set(fullKey, serialized, 'EX', ttl);
      memoryCache.set(fullKey, { value, expires: Date.now() + (ttl * 1000) / 2 });
    },

    async invalidate(): Promise<void> {
      // L1 + L2 löschen + PubSub-Event für andere Server
      memoryCache.delete(fullKey);
      await getClient().del(fullKey);
      await getClient().publish(INVALIDATION_CHANNEL, fullKey);
    },
  };
}

/**
 * Test-Helper: nur in Vitest-Tests verwenden.
 * Schließt die Redis-Connections + löscht alle Cache-Keys.
 */
export async function __resetCacheForTesting(): Promise<void> {
  // L1 (Memory) wird automatisch pro Cache-Instance neu erstellt
  if (cacheClient) {
    try {
      // Lösche alle Cache-Keys (Pattern: cache:*) — sauberer Test-State
      const keys = await cacheClient.keys('cache:*');
      if (keys.length > 0) {
        await cacheClient.del(...keys);
      }
    } catch {
      // ignore
    }
    await cacheClient.quit();
    cacheClient = null;
  }
  if (subscriberClient) {
    await subscriberClient.quit();
    subscriberClient = null;
  }
}
