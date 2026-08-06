/**
 * Plausible Analytics Proxy-Service (Welle 11 #11-6)
 *
 * Server-side wrapper für die Plausible-Stats-API. CORS-blockiert vom Browser
 * aus, daher der Proxy. Wenn PLAUSIBLE_API_KEY + PLAUSIBLE_SITE_ID nicht
 * gesetzt sind, wird der Service no-op und liefert leere Daten — damit
 * die Admin-Page auch in Dev ohne Plausible-Account funktioniert.
 *
 * API-Docs: https://plausible.io/docs/stats-api
 */
import { env } from '../../lib/env.js';
import { logger } from '../../lib/logger.js';

const PLAUSIBLE_API_BASE = 'https://plausible.io/api/v1';

export interface PlausibleEventCount {
  /** Event-Name, z.B. "signup" */
  name: string;
  /** Total-Count im Zeitraum */
  count: number;
}

export interface PlausibleTrendPoint {
  /** ISO-Date YYYY-MM-DD */
  date: string;
  /** Event-Count an dem Tag */
  count: number;
}

export interface PlausibleTopEventsResult {
  /** True wenn echte Plausible-Daten, false wenn mock/empty (Plausible nicht konfiguriert) */
  configured: boolean;
  /** Period-Label, z.B. "7d" */
  period: string;
  /** Top-Events absteigend nach count */
  events: PlausibleEventCount[];
  /** Optional Trend für ein spezifisches Event */
  trend?: PlausibleTrendPoint[];
}

export type PlausiblePeriod = '7d' | '30d' | 'day' | 'month';

const SUPPORTED_PERIODS: PlausiblePeriod[] = ['7d', '30d', 'day', 'month'];

/** Guard: wirft, wenn Plausible nicht konfiguriert ist (z.B. bei Route-Validierung). */
export function isPlausibleConfigured(): boolean {
  return Boolean(env.PLAUSIBLE_API_KEY && env.PLAUSIBLE_SITE_ID);
}

/**
 * Aggregations-Call zu Plausible /api/v1/stats/aggregate
 * Doc: https://plausible.io/docs/stats-api#aggregate-metrics
 *
 * @param metric - "events" (für custom events) oder "visitors" (pageviews)
 * @param period - 7d, 30d, day, month
 * @param eventName - Optional: filter auf custom event
 */
async function callPlausibleAggregate(
  metric: 'events' | 'visitors',
  period: PlausiblePeriod,
  eventName?: string,
): Promise<{ results: { metrics: Record<string, number> } }> {
  const params = new URLSearchParams({
    site_id: env.PLAUSIBLE_SITE_ID,
    period,
    metrics: metric,
  });
  if (eventName) params.set('event:name', eventName);

  const url = `${PLAUSIBLE_API_BASE}/stats/aggregate?${params.toString()}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${env.PLAUSIBLE_API_KEY}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '<no body>');
    logger.warn(
      { url, status: res.status, body: body.slice(0, 200) },
      'plausibleService: aggregate call failed',
    );
    throw new Error(`Plausible API ${res.status}: ${body.slice(0, 200)}`);
  }
  return (await res.json()) as { results: { metrics: Record<string, number> } };
}

/**
 * Trend-Call zu Plausible /api/v1/stats/timeseries
 * Doc: https://plausible.io/docs/stats-api#timeseries
 */
async function callPlausibleTimeseries(
  metric: 'events' | 'visitors',
  period: PlausiblePeriod,
  eventName?: string,
): Promise<{ results: Array<{ date: string; metrics: Record<string, number> }> }> {
  const params = new URLSearchParams({
    site_id: env.PLAUSIBLE_SITE_ID,
    period,
    metrics: metric,
  });
  if (eventName) params.set('event:name', eventName);

  const url = `${PLAUSIBLE_API_BASE}/stats/timeseries?${params.toString()}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${env.PLAUSIBLE_API_KEY}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '<no body>');
    logger.warn(
      { url, status: res.status, body: body.slice(0, 200) },
      'plausibleService: timeseries call failed',
    );
    throw new Error(`Plausible API ${res.status}: ${body.slice(0, 200)}`);
  }
  return (await res.json()) as {
    results: Array<{ date: string; metrics: Record<string, number> }>;
  };
}

/**
 * Bekannte Custom-Events (Welle 11 #11-6).
 * Werden einzeln ge-aggregated und dann gemerged.
 */
const KNOWN_EVENTS = [
  'signup',
  'login',
  'logout',
  'first_order',
  'order_completed',
  'review_created',
  'review_helpful',
  'product_favorited',
  'group_favorited',
  'favorite_added',
  'newsletter_subscribed',
  'beta_signup',
  'pilot_region_registered',
  'admin_action',
] as const;

export type KnownPlausibleEvent = (typeof KNOWN_EVENTS)[number];

/**
 * Top-Events der letzten N Tage (default 7d) via Plausible-Stats-API.
 *
 * - Wenn Plausible nicht konfiguriert ist: liefert leere Liste mit `configured: false`.
 * - Wenn `event`-Param gesetzt: zusätzlich Trend-Daten (timeseries).
 */
export async function getTopEvents(
  period: PlausiblePeriod = '7d',
  event?: string,
): Promise<PlausibleTopEventsResult> {
  if (!isPlausibleConfigured()) {
    return { configured: false, period, events: [], trend: undefined };
  }

  if (!SUPPORTED_PERIODS.includes(period)) {
    period = '7d';
  }

  const events: PlausibleEventCount[] = [];
  for (const name of KNOWN_EVENTS) {
    try {
      const res = await callPlausibleAggregate('events', period, name);
      const count = Number(res.results.metrics[name] ?? 0);
      if (count > 0) events.push({ name, count });
    } catch (err) {
      logger.warn({ err, name }, 'plausibleService: getTopEvents event fetch failed');
      // skip broken event
    }
  }
  events.sort((a, b) => b.count - a.count);

  let trend: PlausibleTrendPoint[] | undefined;
  if (event) {
    try {
      const ts = await callPlausibleTimeseries('events', period, event);
      trend = ts.results.map((r) => ({
        date: r.date,
        count: Number(r.metrics[event] ?? 0),
      }));
    } catch (err) {
      logger.warn({ err, event }, 'plausibleService: getTopEvents trend fetch failed');
      trend = undefined;
    }
  }

  return { configured: true, period, events, trend };
}
