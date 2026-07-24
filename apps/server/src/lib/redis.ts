/**
 * Shared Redis client (ioredis) for rate-limit store + health probes.
 *
 * Lazy-init so importing this module does not open a connection until first use.
 * Offline-queue enabled (like cache.ts) so first commands wait for connect.
 */
import IORedis, { type Redis } from 'ioredis';

let client: Redis | null = null;

function requireRedisUrl(): string {
  const url = process.env.REDIS_URL;
  if (!url) {
    throw new Error('REDIS_URL env var is required');
  }
  return url;
}

/**
 * Shared Redis client (maxRetriesPerRequest: 3). Safe for commands (get/set/incr).
 * Not for BullMQ workers (those need maxRetriesPerRequest: null).
 */
export function getRedisClient(): Redis {
  if (!client) {
    client = new IORedis(requireRedisUrl(), {
      maxRetriesPerRequest: 3,
      // Queue commands while connecting (avoids race on first use)
      enableOfflineQueue: true,
    });
  }
  return client;
}

/**
 * PING Redis. Returns true if PONG, false on any error.
 * Never throws — used by readiness probes.
 */
export async function pingRedis(timeoutMs = 2_000): Promise<boolean> {
  try {
    const redis = getRedisClient();
    const result = await Promise.race([
      redis.ping(),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('redis ping timeout')), timeoutMs);
      }),
    ]);
    return result === 'PONG';
  } catch {
    return false;
  }
}

/**
 * Test-Helper: close shared Redis client.
 */
export async function __resetRedisForTesting(): Promise<void> {
  if (client) {
    try {
      await client.quit();
    } catch {
      try {
        client.disconnect();
      } catch {
        /* ignore */
      }
    }
    client = null;
  }
}
