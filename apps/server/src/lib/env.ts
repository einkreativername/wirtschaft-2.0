/**
 * Server-Env-Config (Welle 5 Plan 04)
 *
 * Zentrale Env-Vars für Server-Module. Validiert beim Module-Load.
 * In Tests werden Stripe-Keys nicht benötigt.
 */

const NODE_ENV = process.env.NODE_ENV ?? 'development';

function firstNonEmpty(primary: string | undefined, fallback: string | undefined): string {
  if (primary && primary.length > 0) return primary;
  if (fallback && fallback.length > 0) return fallback;
  return '';
}

/** `1` und `true` (Gross/Klein) schalten ein. Alles andere ist aus. */
export function isEnabledFlag(value: string | undefined): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return normalized === '1' || normalized === 'true';
}

export const env = {
  // Runtime
  NODE_ENV,
  PORT: Number(process.env.PORT ?? 3001),
  LOG_LEVEL: process.env.LOG_LEVEL ?? 'debug',
  LOG_DIR: process.env.LOG_DIR ?? './logs',
  CORS_ALLOWED_ORIGINS: (process.env.CORS_ALLOWED_ORIGINS ?? '').split(',').filter(Boolean),

  // Database
  DATABASE_URL: process.env.DATABASE_URL ?? '',

  // Redis
  REDIS_URL: process.env.REDIS_URL ?? '',

  // Auth — JWT_SECRET ist kanonisch, JWT_ACCESS_SECRET ein Alias (Railway-Doku).
  JWT_SECRET: firstNonEmpty(process.env.JWT_SECRET, process.env.JWT_ACCESS_SECRET),
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET ?? '',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET ?? '',

  // Push (Welle 4 Plan 05)
  VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY ?? '',
  VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY ?? '',
  VAPID_SUBJECT: process.env.VAPID_SUBJECT ?? 'mailto:hello@wirtschaft.local',

  // Stripe (Welle 5 Plan 04)
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY ?? '',
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET ?? '',

  // SMTP
  SMTP_HOST: process.env.SMTP_HOST ?? 'localhost',
  SMTP_PORT: Number(process.env.SMTP_PORT ?? 1025),
  SMTP_USER: process.env.SMTP_USER ?? '',
  SMTP_PASSWORD: process.env.SMTP_PASSWORD ?? '',
  SMTP_FROM: process.env.SMTP_FROM ?? 'noreply@wirtschaft.local',

  // Plausible Analytics (Welle 11 #11-6)
  PLAUSIBLE_API_KEY: process.env.PLAUSIBLE_API_KEY ?? '',
  PLAUSIBLE_SITE_ID: process.env.PLAUSIBLE_SITE_ID ?? '',

  // W13-4 Demo-Mode (1-Click-Login als Demo-User)
  // Aktiviert POST /api/auth/demo-login. Default: off.
  // Akzeptiert "1" und "true". Getter, damit Tests die Env nach dem Import setzen können.
  get DEMO_MODE(): boolean {
    return isEnabledFlag(process.env.DEMO_MODE);
  },
};

// Production-Warnings (silent in test/dev)
if (NODE_ENV === 'production') {
  if (!env.STRIPE_SECRET_KEY) console.warn('⚠️  STRIPE_SECRET_KEY not set in production');
  if (!env.STRIPE_WEBHOOK_SECRET) console.warn('⚠️  STRIPE_WEBHOOK_SECRET not set in production');
  if (!env.VAPID_PUBLIC_KEY) console.warn('⚠️  VAPID_PUBLIC_KEY not set in production');
  if (env.CORS_ALLOWED_ORIGINS.length === 0) console.warn('⚠️  CORS_ALLOWED_ORIGINS is empty in production');
}
