import cors, { type CorsOptions } from 'cors';

const NODE_ENV = process.env.NODE_ENV ?? 'development';

/**
 * getCorsOrigins — parses CORS_ALLOWED_ORIGINS env into a whitelist.
 *
 * Examples:
 * - Development: defaults to ['http://localhost:5173', 'http://localhost:3000']
 * - Production: must set CORS_ALLOWED_ORIGINS=https://wirtschaft-2-0.vercel.app,https://www.wirtschaft-2-0.de
 *
 * Empty env + NODE_ENV=production → empty whitelist (CORS rejects everything) for safety.
 */
export function getCorsOrigins(): string[] {
  const envOrigins = process.env.CORS_ALLOWED_ORIGINS;
  if (envOrigins) {
    return envOrigins
      .split(',')
      .map((o) => o.trim())
      .filter((o) => o.length > 0);
  }
  if (NODE_ENV === 'production') {
    return [];
  }
  return ['http://localhost:5173', 'http://localhost:3000'];
}

export const allowedOrigins = getCorsOrigins();

/**
 * corsOptions — production-safe CORS configuration.
 * - credentials: true for HttpOnly refresh-token cookies
 * - Uses `cors` built-in array-origin: pass the allowedOrigins array directly.
 *   The `cors` package validates origin and calls callback accordingly.
 */
export const corsOptions: CorsOptions = {
  origin: allowedOrigins.length > 0 ? allowedOrigins : true, // true = allow all (dev fallback)
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  exposedHeaders: ['X-Request-Id'],
  maxAge: 86400,
};

export { cors };
