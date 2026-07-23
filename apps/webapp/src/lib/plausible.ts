import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Plausible Analytics — DSGVO-friendly (kein Cookie, keine IP-Tracking, EU-Hosting).
 *
 * Nur aktiv wenn VITE_PLAUSIBLE_DOMAIN + VITE_PLAUSIBLE_SCRIPT env-vars gesetzt.
 * Production-only (kein Tracking in Dev/Test).
 *
 * Siehe https://plausible.io/docs
 */

const DOMAIN = (import.meta.env['VITE_PLAUSIBLE_DOMAIN'] as string | undefined) ?? '';
const SCRIPT_SRC = (import.meta.env['VITE_PLAUSIBLE_SCRIPT'] as string | undefined) ?? '';
const ENV = (import.meta.env['MODE'] as string | undefined) ?? 'development';

let initialized = false;

/**
 * initPlausible — injects Plausible-Script in <head>.
 * Idempotent: skip if already loaded.
 */
export function initPlausible() {
  if (initialized) return;
  if (ENV !== 'production' || !DOMAIN || !SCRIPT_SRC) return;

  const script = document.createElement('script');
  script.defer = true;
  script.src = SCRIPT_SRC;
  script.setAttribute('data-domain', DOMAIN);
  document.head.appendChild(script);

  initialized = true;
}

/**
 * PlausiblePageview — use in router to track SPA route-changes.
 * Mount once in App, listens to location.pathname.
 */
export function PlausiblePageview() {
  const location = useLocation();
  useEffect(() => {
    if (typeof window === 'undefined' || !initialized) return;
    const w = window as unknown as { plausible?: (event: string, opts?: { u: string }) => void };
    w.plausible?.('pageview', { u: location.pathname });
  }, [location.pathname]);
  return null;
}
