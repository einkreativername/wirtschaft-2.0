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

/**
 * trackEvent — fire a custom Plausible event.
 *
 * @example
 *   trackEvent('signup');
 *   trackEvent('add_to_cart', { props: { productId: '123', price: '4.99' } });
 *
 * Props müssen string-values sein (Plausible-Limit).
 */
export function trackEvent(
  name: string,
  options?: { props?: Record<string, string | number | boolean> },
) {
  if (typeof window === 'undefined' || !initialized) return;
  const w = window as unknown as {
    plausible?: (
      event: string,
      opts?: { u?: string; props?: Record<string, string | number | boolean> },
    ) => void;
  };
  w.plausible?.(name, options);
}

/** Predefined Events (typsicher Zugriff) */
export const PlausibleEvent = {
  // Auth (Welle 11 #11-6)
  signup: (role?: string) =>
    role ? trackEvent('signup', { props: { role } }) : trackEvent('signup'),
  login: () => trackEvent('login'),
  logout: () => trackEvent('logout'),

  // Commerce
  search: (q: string) => trackEvent('search', { props: { query: q } }),
  addToCart: (productId: number, priceCents: number) =>
    trackEvent('add_to_cart', { props: { productId: String(productId), priceCents: String(priceCents) } }),
  removeFromCart: (productId: number) =>
    trackEvent('remove_from_cart', { props: { productId: String(productId) } }),
  checkoutStarted: (orderId: number) =>
    trackEvent('checkout_started', { props: { orderId: String(orderId) } }),
  orderCompleted: (orderId: number, totalCents: number) =>
    trackEvent('order_completed', { props: { orderId: String(orderId), totalCents: String(totalCents) } }),
  firstOrder: (totalCents: number) =>
    trackEvent('first_order', { props: { totalCents: String(totalCents) } }),

  // Engagement
  favoriteAdded: (targetType: 'group' | 'product', targetId: number) =>
    trackEvent('favorite_added', { props: { targetType, targetId: String(targetId) } }),
  productFavorited: (productId: number) =>
    trackEvent('product_favorited', { props: { productId: String(productId) } }),
  groupFavorited: (groupId: number) =>
    trackEvent('group_favorited', { props: { groupId: String(groupId) } }),
  reviewCreated: (productId: number, rating: number) =>
    trackEvent('review_created', { props: { productId: String(productId), rating: String(rating) } }),
  reviewHelpful: (reviewId: number) =>
    trackEvent('review_helpful', { props: { reviewId: String(reviewId) } }),
  messageSent: () => trackEvent('message_sent'),

  // Marketing (Welle 11 #11-6)
  newsletterSubscribed: () => trackEvent('newsletter_subscribed'),
  betaSignup: () => trackEvent('beta_signup'),
  pilotRegionRegistered: (name: string) =>
    trackEvent('pilot_region_registered', { props: { name } }),

  // Admin (Welle 11 #11-6)
  adminAction: (action: string, targetType?: string, targetId?: string | number) => {
    const props: Record<string, string> = { action };
    if (targetType) props['targetType'] = targetType;
    if (targetId !== undefined) props['targetId'] = String(targetId);
    trackEvent('admin_action', { props });
  },
} as const;

/** Für Tests: ob Plausible initialisiert wurde (reset in beforeEach) */
export function _resetPlausibleForTests() {
  initialized = false;
}
export function _isPlausibleInitialized() {
  return initialized;
}
