import cors, { type CorsOptions } from 'cors';

function currentNodeEnv(): string {
  return process.env.NODE_ENV ?? 'development';
}

/**
 * getCorsOrigins — parses CORS_ALLOWED_ORIGINS env into a whitelist.
 *
 * Examples:
 * - Development: defaults to ['http://localhost:5173', 'http://localhost:3000']
 * - Production: must set CORS_ALLOWED_ORIGINS=https://wirtschaft-2-0.vercel.app,https://www.wirtschaft-2-0.de
 *
 * Empty env + NODE_ENV=production → empty whitelist (CORS rejects everything) for safety.
 * NODE_ENV wird bei jedem Aufruf gelesen, nicht beim Modul-Import.
 */
export function getCorsOrigins(): string[] {
  const envOrigins = process.env.CORS_ALLOWED_ORIGINS;
  if (envOrigins) {
    return envOrigins
      .split(',')
      .map((o) => o.trim())
      .filter((o) => o.length > 0);
  }
  if (currentNodeEnv() === 'production') {
    return [];
  }
  return ['http://localhost:5173', 'http://localhost:3000'];
}

/**
 * Origin-Option für das cors-Middleware.
 * Gesetzte CORS_ALLOWED_ORIGINS gewinnen. In Production ohne Liste: false
 * (kein Reflect-All). Ausserhalb Production ohne Liste: Dev-Defaults bzw. true.
 */
export function resolveCorsOrigin(): boolean | string[] {
  const origins = getCorsOrigins();
  if (origins.length > 0) return origins;
  if (currentNodeEnv() === 'production') return false;
  return true;
}

/** OrbStack vergibt https://<service>.<projekt>.orb.local. Die Zone ist nur lokal auflösbar. */
export function isOrbLocalOrigin(origin: string): boolean {
  try {
    const url = new URL(origin);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    return url.hostname === 'orb.local' || url.hostname.endsWith('.orb.local');
  } catch {
    return false;
  }
}

/**
 * CORS_ALLOW_ORB_LOCAL: `true`/`1` an, `false`/`0` aus.
 * Ungesetzt: aus in production, an sonst. Unbekannte Werte folgen dem Default.
 */
export function isOrbLocalCorsEnabled(): boolean {
  const raw = process.env.CORS_ALLOW_ORB_LOCAL?.trim().toLowerCase();
  if (raw === '1' || raw === 'true') return true;
  if (raw === '0' || raw === 'false') return false;
  return currentNodeEnv() !== 'production';
}

/**
 * Erlaubt die konfigurierte Whitelist. *.orb.local nur, wenn das Flag an ist.
 * Leere Liste in Production blockt öffentliche Origins und OrbStack ohne Flag.
 */
export function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true;
  if (isOrbLocalOrigin(origin) && isOrbLocalCorsEnabled()) return true;
  const configured = resolveCorsOrigin();
  if (configured === true) return true;
  if (configured === false) return false;
  return configured.includes(origin);
}

export function corsOriginDelegate(
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void,
): void {
  callback(null, isOriginAllowed(origin));
}

export const allowedOrigins = getCorsOrigins();

/**
 * corsOptions — production-safe CORS configuration.
 * - credentials: true for HttpOnly refresh-token cookies
 * - Uses `cors` built-in array-origin: pass the allowedOrigins array directly.
 *   The `cors` package validates origin and calls callback accordingly.
 */
export const corsOptions: CorsOptions = {
  origin: resolveCorsOrigin(),
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  exposedHeaders: ['X-Request-Id'],
  maxAge: 86400,
};

export { cors };
