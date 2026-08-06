/**
 * public-regions.ts — Public Pilot-Region Hooks (Welle Branding #B.12)
 *
 * Kein Auth nötig. Daten aus /public/regions und /public/regions/:slug.
 * 60s staleTime, da Marketing-Page — frische Daten nicht kritisch.
 */
import { useQuery } from '@tanstack/react-query';
import { API_BASE } from './api.js';

export type PublicRegionStatus = 'HEALTHY' | 'DEGRADED' | 'OFFLINE' | 'UNKNOWN';

export interface PublicRegionSummary {
  slug: string;
  name: string;
  state: string | null;
  population: number | null;
  offlineGuaranteeHours: number;
  edgeNodeCount: number;
  activeEdgeNodeCount: number;
  status: PublicRegionStatus;
  lastHeartbeatAt: string | null;
}

export interface PublicEdgeNodeSummary {
  id: number;
  name: string;
  nodeType: 'LEAF' | 'CLUSTER_HEAD' | 'MUNICIPAL';
  status: PublicRegionStatus;
  minutesSinceLastHeartbeat: number | null;
}

export interface PublicRegionDetail extends PublicRegionSummary {
  edgeNodes: PublicEdgeNodeSummary[];
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: { code?: string } };
    throw new Error(body.error?.code ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function usePublicRegions() {
  return useQuery({
    queryKey: ['public-regions'],
    queryFn: () =>
      fetchJson<{ regions: PublicRegionSummary[] }>(`${API_BASE}/public/regions`),
    staleTime: 60_000,
    refetchInterval: 5 * 60_000, // alle 5min auffrischen
  });
}

export function usePublicRegion(slug: string | null) {
  return useQuery({
    queryKey: ['public-regions', slug],
    queryFn: () =>
      fetchJson<{ region: PublicRegionDetail }>(
        `${API_BASE}/public/regions/${encodeURIComponent(slug ?? '')}`,
      ),
    enabled: Boolean(slug),
    staleTime: 60_000,
  });
}
