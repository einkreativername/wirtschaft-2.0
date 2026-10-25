import { API_BASE } from './api.js';

/**
 * Ein gemeinsamer Refresh pro Seitenladen, solange kein Token zurückkommt.
 *
 * Ohne Session rufen Mount-Effekt und parallele 401s sonst jeweils
 * POST /auth/refresh auf und laufen ins Auth-Rate-Limit.
 * Laufende und bereits fehlgeschlagene Versuche teilen sich ein Promise.
 * `force` (proaktiver Refresh) und `resetAuthRefreshState` (Login) starten neu.
 */
let inFlight: Promise<string | null> | null = null;
let failedAttempt: Promise<string | null> | null = null;

export function resetAuthRefreshState(): void {
  inFlight = null;
  failedAttempt = null;
}

export function refreshAccessToken(options?: { force?: boolean }): Promise<string | null> {
  if (options?.force) failedAttempt = null;
  if (!options?.force && failedAttempt) return failedAttempt;
  if (inFlight) return inFlight;

  const slot: { promise: Promise<string | null> | null } = { promise: null };
  slot.promise = (async () => {
    try {
      const response = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) {
        failedAttempt = Promise.resolve(null);
        return null;
      }
      const data = (await response.json()) as { accessToken?: string };
      const token = data.accessToken ?? null;
      if (!token) {
        failedAttempt = Promise.resolve(null);
        return null;
      }
      failedAttempt = null;
      return token;
    } catch {
      failedAttempt = Promise.resolve(null);
      return null;
    } finally {
      if (inFlight === slot.promise) inFlight = null;
    }
  })();
  inFlight = slot.promise;
  return slot.promise;
}
