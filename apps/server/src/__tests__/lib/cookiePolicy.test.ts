import { describe, expect, it } from 'vitest';
import { resolveCookieSecure, resolveRefreshCookieFlags, resolveRefreshCookiePath } from '../../lib/cookiePolicy.js';

describe('resolveRefreshCookieFlags', () => {
  it('defaults to Secure in production and not Secure otherwise', () => {
    expect(resolveCookieSecure({ NODE_ENV: 'production' })).toBe(true);
    expect(resolveCookieSecure({ NODE_ENV: 'development' })).toBe(false);
    expect(resolveCookieSecure({ NODE_ENV: 'test' })).toBe(false);
    expect(resolveRefreshCookieFlags({ NODE_ENV: 'production' })).toEqual({
      secure: true,
      sameSite: 'lax',
    });
  });

  it('COOKIE_SECURE overrides the production default', () => {
    expect(resolveCookieSecure({ NODE_ENV: 'production', COOKIE_SECURE: 'false' })).toBe(false);
    expect(resolveCookieSecure({ NODE_ENV: 'production', COOKIE_SECURE: '0' })).toBe(false);
    expect(resolveCookieSecure({ NODE_ENV: 'development', COOKIE_SECURE: 'true' })).toBe(true);
    expect(resolveCookieSecure({ NODE_ENV: 'development', COOKIE_SECURE: '1' })).toBe(true);
  });

  it('keeps an explicit SameSite when it is valid with the Secure flag', () => {
    expect(
      resolveRefreshCookieFlags({
        NODE_ENV: 'production',
        COOKIE_SECURE: 'true',
        COOKIE_SAMESITE: 'none',
      }),
    ).toEqual({ secure: true, sameSite: 'none' });
    expect(
      resolveRefreshCookieFlags({
        NODE_ENV: 'production',
        COOKIE_SAMESITE: 'strict',
      }),
    ).toEqual({ secure: true, sameSite: 'strict' });
  });

  it('coerces SameSite=None to Lax when Secure is off', () => {
    expect(
      resolveRefreshCookieFlags({
        NODE_ENV: 'production',
        COOKIE_SECURE: 'false',
        COOKIE_SAMESITE: 'none',
      }),
    ).toEqual({ secure: false, sameSite: 'lax' });
  });

  it('keeps the refresh cookie on /auth unless a proxy prefix is forwarded', () => {
    expect(resolveRefreshCookiePath(undefined, {})).toBe('/auth');
    expect(resolveRefreshCookiePath('/api', {})).toBe('/api/auth');
    expect(resolveRefreshCookiePath('/api/', {})).toBe('/api/auth');
    expect(resolveRefreshCookiePath('https://evil.example', {})).toBe('/auth');
    expect(resolveRefreshCookiePath(undefined, { COOKIE_PATH: '/api/auth' })).toBe('/api/auth');
  });

  it('ignores unknown SameSite values', () => {
    expect(
      resolveRefreshCookieFlags({
        NODE_ENV: 'development',
        COOKIE_SAMESITE: 'maybe',
      }),
    ).toEqual({ secure: false, sameSite: 'lax' });
  });
});
