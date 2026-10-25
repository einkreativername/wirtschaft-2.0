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
