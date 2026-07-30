import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './auth-context.js';

// ─── Legacy: Mock-Dashboard ───────────────────────────────────────

export interface MunicipalDashboardData {
  region: string;
  generatedAt: string;
  mock: boolean;
  kpis: {
    producers: number;
    consumers: number;
    orders30d: number;
    revenue30dCents: number;
    co2SavedKg: number;
    foodWasteAvoidedKg: number;
  };
  ordersTrend: Array<{ month: string; orders: number; revenueCents: number; co2Kg: number }>;
  topProducers: Array<{ name: string; revenueCents: number; orders: number }>;
  categoryMix: Array<{ category: string; value: number }>;
  co2Cumulative: Array<{ month: string; orders: number; revenueCents: number; co2Kg: number }>;
  pickupHeatmap: Array<{ weekday: string; location: string; pickups: number }>;
}

export function useMunicipalDashboard(region = 'Musterregion') {
  const { api, user } = useAuth();
  const allowed = user?.role === 'MUNICIPAL' || user?.role === 'ADMIN';
  return useQuery({
    queryKey: ['municipal', 'dashboard', region],
    queryFn: () =>
      api.request<MunicipalDashboardData>(
        `/municipal/dashboard?region=${encodeURIComponent(region)}`,
      ),
    enabled: allowed,
    staleTime: 60_000,
  });
}

// ─── Dorflife: Pilot + Edge-Nodes (Welle 10) ───────────────────────

export type PilotStatus = 'PENDING' | 'APPROVED' | 'ACTIVE' | 'ARCHIVED';
export type EdgeNodeType = 'LEAF' | 'CLUSTER_HEAD' | 'MUNICIPAL';
export type EdgeNodeStatus = 'OK' | 'DEGRADED' | 'OFFLINE' | 'UNKNOWN';

export interface PilotRegion {
  id: number;
  municipalUserId: number;
  name: string;
  slug: string;
  state: string;
  population: number | null;
  areaKm2: number | null;
  status: PilotStatus;
  approvedAt: string | null;
  approvedBy: number | null;
  goLiveAt: string | null;
  notes: string | null;
  dataResidency: boolean;
  offlineGuaranteeHours: number;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface EdgeNode {
  id: number;
  pilotRegionId: number;
  name: string;
  nodeType: EdgeNodeType;
  hardwareId: string | null;
  ipAddress: string | null;
  macAddress: string | null;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  lastHeartbeatAt: string | null;
  lastHeartbeatStatus: EdgeNodeStatus;
  firmwareVersion: string | null;
  storageGb: number | null;
  ramMb: number | null;
  isActive: boolean;
  commissionedAt: string | null;
  decommissionedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface PilotKpi {
  pilotRegionId: number;
  pilotName: string;
  status: PilotStatus;
  edgeNodeCount: number;
  onlineEdgeNodeCount: number;
  lastHeartbeatAt: string | null;
  dataResidency: boolean;
  offlineGuaranteeHours: number;
}

export interface OfflineReport {
  offlineNodes: Array<EdgeNode & { hoursSinceHeartbeat: number | null }>;
  total: number;
  online: number;
  degraded: number;
  offline: number;
  unknown: number;
}

export function usePilotKpi() {
  const { api, user } = useAuth();
  return useQuery({
    queryKey: ['municipal', 'pilot-kpi'],
    queryFn: () => api.request<{ kpi: PilotKpi | null }>('/municipal/kpi'),
    enabled: user?.role === 'MUNICIPAL' || user?.role === 'ADMIN',
    staleTime: 30_000,
    refetchInterval: 60_000, // Heartbeat alle 60s
  });
}

export function useMyPilot() {
  const { api, user } = useAuth();
  return useQuery({
    queryKey: ['municipal', 'pilot', 'mine'],
    queryFn: () =>
      api.request<{ pilot: PilotRegion | null; pilots?: PilotRegion[] }>('/municipal/pilot'),
    enabled: user?.role === 'MUNICIPAL' || user?.role === 'ADMIN',
  });
}

export interface CreatePilotInput {
  name: string;
  slug: string;
  state?: string;
  population?: number;
  areaKm2?: number;
  notes?: string;
  dataResidency?: boolean;
  offlineGuaranteeHours?: number;
  latitude?: number;
  longitude?: number;
}

export function useCreatePilot() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePilotInput) =>
      api.request<{ pilot: PilotRegion }>('/municipal/pilot', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['municipal', 'pilot'] });
    },
  });
}

export function useUpdatePilot() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<CreatePilotInput> & { id: number }) =>
      api.request<{ pilot: PilotRegion }>(`/municipal/pilot/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['municipal', 'pilot'] });
    },
  });
}

export function useTransitionPilot() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, to }: { id: number; to: PilotStatus }) =>
      api.request<{ pilot: PilotRegion }>(`/municipal/pilot/${id}/status`, {
        method: 'POST',
        body: JSON.stringify({ to }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['municipal', 'pilot'] });
      qc.invalidateQueries({ queryKey: ['municipal', 'pilot-kpi'] });
    },
  });
}

export function useEdgeNodes(filters: { pilotRegionId?: number; nodeType?: EdgeNodeType } = {}) {
  const { api, user } = useAuth();
  return useQuery({
    queryKey: ['municipal', 'edge-nodes', filters],
    queryFn: () => {
      const params = new URLSearchParams();
      if (filters.pilotRegionId) params.set('pilotRegionId', String(filters.pilotRegionId));
      if (filters.nodeType) params.set('nodeType', filters.nodeType);
      const qs = params.toString();
      return api.request<{ nodes: EdgeNode[] }>(`/municipal/edge-nodes${qs ? `?${qs}` : ''}`);
    },
    enabled: user?.role === 'MUNICIPAL' || user?.role === 'ADMIN',
    refetchInterval: 60_000,
  });
}

export interface CreateEdgeNodeInput {
  pilotRegionId: number;
  name: string;
  nodeType: EdgeNodeType;
  hardwareId?: string;
  ipAddress?: string;
  macAddress?: string;
  latitude?: number;
  longitude?: number;
  address?: string;
  firmwareVersion?: string;
  storageGb?: number;
  ramMb?: number;
  notes?: string;
}

export function useCreateEdgeNode() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateEdgeNodeInput) =>
      api.request<{ node: EdgeNode }>('/municipal/edge-nodes', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['municipal', 'edge-nodes'] });
      qc.invalidateQueries({ queryKey: ['municipal', 'pilot-kpi'] });
    },
  });
}

export function useUpdateEdgeNode() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<CreateEdgeNodeInput> & { id: number }) =>
      api.request<{ node: EdgeNode }>(`/municipal/edge-nodes/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['municipal', 'edge-nodes'] });
    },
  });
}

export function useDecommissionEdgeNode() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      api.request<{ node: EdgeNode }>(`/municipal/edge-nodes/${id}/decommission`, {
        method: 'POST',
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['municipal', 'edge-nodes'] });
    },
  });
}

export function useEdgeNodeHeartbeat() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status?: EdgeNodeStatus }) =>
      api.request<{ node: EdgeNode }>(`/municipal/edge-nodes/${id}/heartbeat`, {
        method: 'POST',
        body: JSON.stringify({ status: status ?? 'OK' }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['municipal', 'edge-nodes'] });
      qc.invalidateQueries({ queryKey: ['municipal', 'pilot-kpi'] });
    },
  });
}

export function useOfflineReport(pilotRegionId: number | null, thresholdHours = 48) {
  const { api, user } = useAuth();
  return useQuery({
    queryKey: ['municipal', 'edge-nodes', 'report', pilotRegionId, thresholdHours],
    queryFn: () =>
      api.request<{ report: OfflineReport }>(
        `/municipal/edge-nodes/report?pilotRegionId=${pilotRegionId}&thresholdHours=${thresholdHours}`,
      ),
    enabled: !!pilotRegionId && (user?.role === 'MUNICIPAL' || user?.role === 'ADMIN'),
    refetchInterval: 60_000,
  });
}

// ─── Municipal-Profile (eigene Daten) ─────────────────────────────

export interface MunicipalProfile {
  id: number;
  userId: number;
  municipality: string;
  municipalityCode: string | null;
  district: string | null;
  state: string | null;
  contactPerson: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  phoneOffice: string | null;
  department: string | null;
  isVerified: boolean;
  serviceZipCodes: string[] | null;
  serviceAreaGeo: Record<string, unknown> | null;
  registeredProducers: number;
  registeredConsumers: number;
  monthlyOrders: number;
  co2SavedKg: number;
  pilotRegionId: number | null;
  createdAt: string;
  updatedAt: string;
}

export function useMunicipalProfile() {
  const { api, user } = useAuth();
  return useQuery({
    queryKey: ['municipal', 'profile', 'mine'],
    queryFn: () => api.request<{ profile: MunicipalProfile }>('/municipal/profile'),
    enabled: user?.role === 'MUNICIPAL' || user?.role === 'ADMIN',
  });
}

export interface UpdateMunicipalProfileInput {
  municipality?: string;
  municipalityCode?: string | null;
  district?: string | null;
  state?: string | null;
  contactPerson?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  phoneOffice?: string | null;
  department?: string | null;
  serviceZipCodes?: string[] | null;
  serviceAreaGeo?: Record<string, unknown> | null;
}

export function useUpdateMunicipalProfile() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateMunicipalProfileInput) =>
      api.request<{ profile: MunicipalProfile }>('/municipal/profile', {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['municipal', 'profile'] });
    },
  });
}
