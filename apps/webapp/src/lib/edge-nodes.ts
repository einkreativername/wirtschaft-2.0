/**
 * Edge-Nodes API Hooks (Welle 11 #11-1)
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './auth-context.js';

export type ComputedHealthStatus = 'ONLINE' | 'DEGRADED' | 'OFFLINE' | 'UNKNOWN';
export type EdgeNodeType = 'LEAF' | 'CLUSTER_HEAD' | 'MUNICIPAL';

export interface EdgeNodeHealth {
  id: number;
  name: string;
  nodeType: EdgeNodeType;
  pilotRegionId: number;
  lastHeartbeatAt: string | null;
  lastHeartbeatStatus: string | null;
  status: ComputedHealthStatus;
  minutesSinceLastHeartbeat: number | null;
  uptime24h: number;
  uptime7d: number;
  uptime30d: number;
  isActive: boolean;
}

export interface EdgeNodeHealthSummary {
  total: number;
  online: number;
  degraded: number;
  offline: number;
  unknown: number;
}

interface EdgeNodeHealthListResponse {
  items: EdgeNodeHealth[];
}

interface EdgeNodeHealthSummaryResponse extends EdgeNodeHealthSummary {
  // may also have items but we don't need them
}

export function useAdminEdgeNodesHealth(filters: { pilotRegionId?: number; nodeType?: EdgeNodeType; isActive?: boolean } = {}) {
  const { api } = useAuth();
  return useQuery({
    queryKey: ['edge-nodes-health', filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.pilotRegionId) params.set('pilotRegionId', String(filters.pilotRegionId));
      if (filters.nodeType) params.set('nodeType', filters.nodeType);
      if (filters.isActive !== undefined) params.set('isActive', String(filters.isActive));
      const qs = params.toString();
      return api.request<EdgeNodeHealthListResponse>(`/admin/edge-nodes${qs ? `?${qs}` : ''}`);
    },
    refetchInterval: 30_000, // 30s auto-refresh
  });
}

export function useAdminEdgeNodesSummary(filters: { pilotRegionId?: number } = {}) {
  const { api } = useAuth();
  return useQuery({
    queryKey: ['edge-nodes-summary', filters],
    queryFn: async () => {
      const qs = filters.pilotRegionId ? `?pilotRegionId=${filters.pilotRegionId}` : '';
      return api.request<EdgeNodeHealthSummaryResponse>(`/admin/edge-nodes/summary${qs}`);
    },
    refetchInterval: 30_000,
  });
}

export function useMunicipalEdgeNodesHealth() {
  const { api } = useAuth();
  return useQuery({
    queryKey: ['edge-nodes-municipal'],
    queryFn: async () => api.request<EdgeNodeHealthListResponse & EdgeNodeHealthSummary>(`/municipal/edge-nodes`),
    refetchInterval: 30_000,
  });
}

export function useTriggerHeartbeat() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      api.request<{ node: { id: number } }>(`/admin/edge-nodes/${id}/heartbeat`, {
        method: 'POST',
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['edge-nodes-health'] });
      void qc.invalidateQueries({ queryKey: ['edge-nodes-summary'] });
      void qc.invalidateQueries({ queryKey: ['edge-nodes-municipal'] });
    },
  });
}
