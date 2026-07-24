/**
 * Redis-backed Store for express-rate-limit (cluster-safe, #P.6).
 *
 * Fixed-window counter via INCR + PEXPIRE. Each rate-limiter instance
 * should get its own store (or distinct prefix) — express-rate-limit
 * validates unshared stores.
 */
import type { Store, ClientRateLimitInfo, Options } from 'express-rate-limit';
import { getRedisClient } from '../lib/redis.js';

export interface RedisRateLimitStoreOptions {
  /** Key prefix (default `rl:`). Must differ per rate-limiter if shared Redis. */
  prefix?: string;
}

export class RedisRateLimitStore implements Store {
  public readonly localKeys = false;
  public prefix: string;
  private windowMs = 60_000;

  constructor(options: RedisRateLimitStoreOptions = {}) {
    this.prefix = options.prefix ?? 'rl:';
  }

  init(options: Options): void {
    this.windowMs = options.windowMs;
  }

  private fullKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  async get(key: string): Promise<ClientRateLimitInfo | undefined> {
    const redis = getRedisClient();
    const redisKey = this.fullKey(key);
    const [hitsRaw, ttl] = await Promise.all([
      redis.get(redisKey),
      redis.pttl(redisKey),
    ]);
    if (hitsRaw === null) return undefined;
    const totalHits = Number(hitsRaw);
    if (!Number.isFinite(totalHits)) return undefined;
    const resetTime =
      ttl > 0 ? new Date(Date.now() + ttl) : new Date(Date.now() + this.windowMs);
    return { totalHits, resetTime };
  }

  async increment(key: string): Promise<ClientRateLimitInfo> {
    const redis = getRedisClient();
    const redisKey = this.fullKey(key);

    // Atomic: INCR then ensure TTL on first hit (or missing TTL)
    const totalHits = await redis.incr(redisKey);
    let ttl = await redis.pttl(redisKey);

    if (totalHits === 1 || ttl < 0) {
      await redis.pexpire(redisKey, this.windowMs);
      ttl = this.windowMs;
    }

    return {
      totalHits,
      resetTime: new Date(Date.now() + Math.max(ttl, 0)),
    };
  }

  async decrement(key: string): Promise<void> {
    const redis = getRedisClient();
    const redisKey = this.fullKey(key);
    const value = await redis.decr(redisKey);
    if (value <= 0) {
      await redis.del(redisKey);
    }
  }

  async resetKey(key: string): Promise<void> {
    const redis = getRedisClient();
    await redis.del(this.fullKey(key));
  }
}
