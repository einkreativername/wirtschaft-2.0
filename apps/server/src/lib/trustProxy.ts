/**
 * TRUST_PROXY steuert Express `trust proxy`.
 * Default aus: sonst landet jede Client-IP hinter einem Proxy im selben
 * Rate-Limit-Topf, und express-rate-limit wirft ERR_ERL_UNEXPECTED_X_FORWARDED_FOR.
 *
 * - unset, `false`, `0` → aus
 * - `true` → allen Proxies vertrauen
 * - positive Ganzzahl (`1`, `2`, …) → so viele Hops
 * Unbekanntes fällt auf aus zurück.
 */
export function resolveTrustProxy(env: NodeJS.ProcessEnv = process.env): boolean | number {
  const raw = env.TRUST_PROXY?.trim().toLowerCase();
  if (!raw || raw === 'false' || raw === '0') return false;
  if (raw === 'true') return true;
  if (/^[1-9]\d*$/.test(raw)) {
    const hops = Number(raw);
    if (Number.isSafeInteger(hops)) return hops;
  }
  return false;
}
