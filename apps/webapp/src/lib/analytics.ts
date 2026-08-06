/**
 * Analytics API Hooks (Welle 11 #11-6)
 *
 * Server-side Proxy für Plausible-Stats-API. Wenn PLAUSIBLE_API_KEY +
 * PLAUSIBLE_SITE_ID nicht konfiguriert sind, liefert der Server
 * `configured: false` — die UI zeigt dann einen Hinweis.
 */
import { useQuery } from '@tanstack/react-query';
import { useAuth } from './auth-context.js';

export interface PlausibleEventCount {
  name: string;
  count: number;
}

export interface PlausibleTrendPoint {
  date: string;
  count: number;
}

export interface PlausibleTopEvents {
  configured: boolean;
  period: string;
  events: PlausibleEventCount[];
  trend?: PlausibleTrendPoint[];
}

export type PlausiblePeriod = '7d' | '30d' | 'day' | 'month';

export interface UsePlausibleTopEventsOptions {
  period?: PlausiblePeriod;
  event?: string;
  enabled?: boolean;
}

export function usePlausibleTopEvents({
  period = '7d',
  event,
  enabled = true,
}: UsePlausibleTopEventsOptions = {}) {
  const { api } = useAuth();
  return useQuery({
    queryKey: ['plausible-top-events', period, event],
    queryFn: async () => {
      const params = new URLSearchParams({ period });
      if (event) params.set('event', event);
      return api.request<PlausibleTopEvents>(
        `/admin/analytics/plausible?${params.toString()}`,
      );
    },
    enabled,
    staleTime: 60_000, // 1 min
  });
}
