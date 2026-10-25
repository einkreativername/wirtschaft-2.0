/**
 * Refresh-Cookie-Flags.
 *
 * COOKIE_SECURE:
 *   "1" | "true"  → Secure
 *   "0" | "false" → kein Secure (http://localhost bei NODE_ENV=production)
 *   unset         → Secure genau dann, wenn NODE_ENV=production
 *
 * COOKIE_SAMESITE: lax | strict | none (Default lax).
 * SameSite=None ist ohne Secure ungültig und fällt auf lax zurück.
 */

export type CookieSameSite = 'lax' | 'strict' | 'none';

export interface RefreshCookieFlags {
  secure: boolean;
  sameSite: CookieSameSite;
}

function isTruthy(value: string): boolean {
  return value === '1' || value === 'true';
}

function isFalsy(value: string): boolean {
  return value === '0' || value === 'false';
}

export function resolveCookieSecure(env: NodeJS.ProcessEnv = process.env): boolean {
  const raw = env.COOKIE_SECURE?.trim().toLowerCase();
  if (raw && isTruthy(raw)) return true;
  if (raw && isFalsy(raw)) return false;
  return env.NODE_ENV === 'production';
}

export function resolveRefreshCookieFlags(env: NodeJS.ProcessEnv = process.env): RefreshCookieFlags {
  const secure = resolveCookieSecure(env);
  const requested = env.COOKIE_SAMESITE?.trim().toLowerCase();
  let sameSite: CookieSameSite = 'lax';
  if (requested === 'lax' || requested === 'strict' || requested === 'none') {
    sameSite = requested;
  }
  // Browser verwerfen SameSite=None ohne Secure.
  if (sameSite === 'none' && !secure) {
    sameSite = 'lax';
  }
  return { secure, sameSite };
}

/**
 * Cookie-Path des Refresh-Tokens.
 * Default `/auth` (direkte API). `COOKIE_PATH` überschreibt.
 * `X-Forwarded-Prefix: /api` (Proxy mit Prefix-Strip) ergibt `/api/auth`,
 * sonst schickt der Browser das Cookie nicht an `/api/auth/refresh`.
 */
export function resolveRefreshCookiePath(forwardedPrefix?: string | null, env: NodeJS.ProcessEnv = process.env): string {
  const explicit = env.COOKIE_PATH?.trim();
  if (explicit) return isSafeCookiePath(explicit) ? stripTrailingSlash(explicit) : '/auth';
  const prefix = forwardedPrefix?.split(',')[0]?.trim() ?? '';
  if (!prefix || !isSafeCookiePath(prefix)) return '/auth';
  return `${stripTrailingSlash(prefix)}/auth`;
}

function stripTrailingSlash(value: string): string {
  return value.length > 1 ? value.replace(/\/+$/, '') : value;
}

function isSafeCookiePath(value: string): boolean {
  return value.startsWith('/') && !value.includes('..') && /^\/[A-Za-z0-9._~/-]*$/.test(value);
}
