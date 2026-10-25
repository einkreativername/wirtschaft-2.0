/**
 * Auth-Rate-Limit (POST/GET /auth/*).
 *
 * Default bleibt 10 Requests pro 15 Minuten und IP.
 * AUTH_RATE_LIMIT_MAX und AUTH_RATE_LIMIT_WINDOW_MS überschreiben das,
 * ungültige Werte fallen auf den Default zurück.
 * AUTH_RATE_LIMIT_DISABLED=1 schaltet den Limiter ab (siehe createRateLimiter).
 */

const DEFAULT_MAX = 10;
const DEFAULT_WINDOW_MS = 15 * 60 * 1000;

export interface AuthRateLimitConfig {
  max: number;
  windowMs: number;
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) return fallback;
  return value;
}

export function resolveAuthRateLimit(env: NodeJS.ProcessEnv = process.env): AuthRateLimitConfig {
  return {
    max: parsePositiveInt(env.AUTH_RATE_LIMIT_MAX, DEFAULT_MAX),
    windowMs: parsePositiveInt(env.AUTH_RATE_LIMIT_WINDOW_MS, DEFAULT_WINDOW_MS),
  };
}
