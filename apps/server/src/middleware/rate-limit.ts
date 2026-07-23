import rateLimit, { type RateLimitRequestHandler } from 'express-rate-limit';
import { sendError } from '../lib/error.js';

/**
 * createRateLimiter — factory for IP-basiertes Rate-Limiting.
 *
 * Defaults für /auth/* (Brute-Force-Schutz):
 * - 10 Requests / 15 Minuten / IP
 * - Skip successful requests (200-299) damit echte User nicht blockiert werden
 * - Custom-Handler gibt 429 + JSON zurück
 *
 * Für Production: in-memory store ist NICHT cluster-safe. Bei Multi-Instance:
 * `rate-limit-redis` als store nutzen. Aktuell OK für MVP.
 */
export function createRateLimiter(options: {
  windowMs?: number;
  max?: number;
  skipSuccessful?: boolean;
  message?: string;
} = {}): RateLimitRequestHandler {
  return rateLimit({
    windowMs: options.windowMs ?? 15 * 60 * 1000, // 15 min
    max: options.max ?? 10,
    standardHeaders: true, // RateLimit-* headers
    legacyHeaders: false,
    // For auth: count ALL requests (success + failure) — brute-force protection
    // For other routes: pass skipSuccessfulRequests: true via options if needed
    skipSuccessfulRequests: options.skipSuccessful ?? false,
    handler: (_req, res, _next, options) => {
      sendError(
        res,
        429,
        options.message?.message ?? 'Too many requests, please try again later.',
        'RATE_LIMITED',
      );
    },
  });
}
