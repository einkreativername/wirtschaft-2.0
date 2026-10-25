import { describe, expect, it } from 'vitest';
import { resolveAuthRateLimit } from '../../lib/authRateLimit.js';

describe('resolveAuthRateLimit', () => {
  it('keeps the default of 10 requests per 15 minutes', () => {
    expect(resolveAuthRateLimit({})).toEqual({
      max: 10,
      windowMs: 15 * 60 * 1000,
    });
  });

  it('reads max and window from the environment', () => {
    expect(
      resolveAuthRateLimit({
        AUTH_RATE_LIMIT_MAX: '40',
        AUTH_RATE_LIMIT_WINDOW_MS: '60000',
      }),
    ).toEqual({ max: 40, windowMs: 60_000 });
  });

  it('falls back when the values are not positive integers', () => {
    expect(
      resolveAuthRateLimit({
        AUTH_RATE_LIMIT_MAX: '0',
        AUTH_RATE_LIMIT_WINDOW_MS: 'abc',
      }),
    ).toEqual({ max: 10, windowMs: 15 * 60 * 1000 });
    expect(resolveAuthRateLimit({ AUTH_RATE_LIMIT_MAX: '-3' }).max).toBe(10);
    expect(resolveAuthRateLimit({ AUTH_RATE_LIMIT_WINDOW_MS: '1.5' }).windowMs).toBe(15 * 60 * 1000);
  });
});
