import rateLimit, { type RateLimitRequestHandler } from 'express-rate-limit';
import { sendError } from '../lib/error.js';
import { RedisRateLimitStore } from './redis-rate-limit-store.js';

export interface RateLimiterOptions {
  windowMs?: number;
  max?: number;
  skipSuccessful?: boolean;
  message?: string;
  /** Force memory store (tests). Default: Redis outside test env. */
  forceMemory?: boolean;
  /** Optional Redis key prefix (unique per limiter when sharing Redis). */
  redisPrefix?: string;
  /**
   * Wenn gesetzt, komplett deaktiviert (für Dev/Tests).
   * Override per env: AUTH_RATE_LIMIT_DISABLED=1 oder RATE_LIMIT_DISABLED=1
   */
  disabled?: boolean;
}

/**
 * createRateLimiter — factory for IP-basiertes Rate-Limiting.
 *
 * Defaults für /auth/* (Brute-Force-Schutz):
 * - 10 Requests / 15 Minuten / IP
 * - Custom-Handler gibt 429 + JSON zurück
 *
 * Production / non-test: Redis store (cluster-safe, #P.6).
 * Test / forceMemory: built-in MemoryStore.
 * passOnStoreError: request passes if Redis is briefly down.
 */
export function createRateLimiter(options: RateLimiterOptions = {}): RateLimitRequestHandler | ((req: unknown, res: unknown, next: unknown) => void) {
  // Welle 12 #W12-8 Fix: env-override für Dev. AUTH_RATE_LIMIT_DISABLED=1 oder
  // RATE_LIMIT_DISABLED=1 → komplett bypass (kein Limiter).
  const disabled =
    options.disabled ||
    process.env.AUTH_RATE_LIMIT_DISABLED === '1' ||
    process.env.RATE_LIMIT_DISABLED === '1' ||
    process.env.NODE_ENV === 'development' && process.env.RATE_LIMIT_DISABLED === 'dev';

  if (disabled) {
    // No-op middleware
    return (_req: unknown, _res: unknown, next: unknown) => (next as (err?: unknown) => void)();
  }

  const windowMs = options.windowMs ?? 15 * 60 * 1000;
  const useRedis =
    !options.forceMemory &&
    process.env.NODE_ENV !== 'test' &&
    Boolean(process.env.REDIS_URL);

  return rateLimit({
    windowMs,
    max: options.max ?? 10,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: options.skipSuccessful ?? false,
    passOnStoreError: true,
    store: useRedis
      ? new RedisRateLimitStore({
          prefix: options.redisPrefix ?? `rl:${windowMs}:`,
        })
      : undefined,
    handler: (_req, res, _next, opts) => {
      sendError(
        res,
        429,
        opts.message?.message ?? 'Too many requests, please try again later.',
        'RATE_LIMITED',
      );
    },
  });
}
