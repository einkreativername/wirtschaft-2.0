/**
 * demo-mode.ts — W13-4 — Feature-Flag für Demo-Mode.
 *
 * Wird per ENV gesteuert:
 * - VITE_DEMO_MODE=true → Feature aktiv
 * - VITE_DEMO_MODE=false/undefined → Feature inaktiv
 *
 * Auf der Server-Seite muss DEMO_MODE=1 oder DEMO_MODE=true gesetzt sein,
 * sonst gibt der /api/auth/demo-login Endpoint 404 zurück.
 *
 * See: docs/superpowers/plans/welle-13/welle-13-04-onboarding-demo.md
 */

/** User-E-Mail des Demo-Accounts (fix, server-seitig fest verdrahtet) */
export const DEMO_USER_EMAIL = 'demo@wirtschaft.local';

const envValue = (import.meta.env['VITE_DEMO_MODE'] as string | undefined) ?? '';
export const isDemoModeEnabled: boolean = envValue === 'true' || envValue === '1';

/**
 * Erkennt ob der aktuelle User der Demo-User ist (per E-Mail).
 * Funktioniert nur client-seitig, da die User-Daten aus dem Auth-Context kommen.
 */
export function isDemoUser(user: { email?: string | null } | null | undefined): boolean {
  if (!user || !user.email) return false;
  return user.email.toLowerCase() === DEMO_USER_EMAIL;
}
