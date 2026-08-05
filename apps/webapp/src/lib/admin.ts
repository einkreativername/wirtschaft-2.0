/**
 * Admin API hooks (Welle 6 Plan 01)
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './auth-context.js';

export interface PlatformStats {
  totalUsers: number;
  totalProducers: number;
  totalGroups: number;
  orders30d: number;
  revenue30dCents: number;
  pendingVerifications: number;
  activeUsers: number;
}

export interface AdminUser {
  id: number;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  isActive: boolean;
  onboarded: boolean;
  emailVerified: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface ListUsersParams {
  q?: string;
  role?: string;
  isActive?: boolean;
  limit?: number;
  offset?: number;
  sortBy?: 'createdAt' | 'email' | 'role';
  sortDir?: 'asc' | 'desc';
}

export interface RecentActivityItem {
  type: 'user_registered' | 'order_created' | 'group_created';
  id: number;
  label: string;
  createdAt: string;
}

export interface AdminGroup {
  id: number;
  name: string;
  type: string;
  subcategory: string | null;
  isVerified: boolean;
  isActive: boolean;
  memberCount: number;
  productCount: number;
  createdAt: string;
}

function buildUsersQuery(params: ListUsersParams): string {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.role) sp.set('role', params.role);
  if (params.isActive !== undefined) sp.set('isActive', String(params.isActive));
  if (params.limit) sp.set('limit', String(params.limit));
  if (params.offset) sp.set('offset', String(params.offset));
  if (params.sortBy) sp.set('sortBy', params.sortBy);
  if (params.sortDir) sp.set('sortDir', params.sortDir);
  const qs = sp.toString();
  return qs ? `/admin/users?${qs}` : '/admin/users';
}

export function usePlatformStats() {
  const { api, user } = useAuth();
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => api.request<PlatformStats>('/admin/stats'),
    enabled: user?.role === 'ADMIN',
    staleTime: 30_000,
  });
}

export function useAdminActivity(limit = 10) {
  const { api, user } = useAuth();
  return useQuery({
    queryKey: ['admin', 'activity', limit],
    queryFn: () => api.request<{ activity: RecentActivityItem[] }>(`/admin/activity?limit=${limit}`),
    enabled: user?.role === 'ADMIN',
    staleTime: 30_000,
  });
}

export function useAdminUsers(params: ListUsersParams) {
  const { api, user } = useAuth();
  return useQuery({
    queryKey: ['admin', 'users', params],
    queryFn: () =>
      api.request<{ users: AdminUser[]; total: number; limit: number; offset: number }>(
        buildUsersQuery(params),
      ),
    enabled: user?.role === 'ADMIN',
  });
}

export function useUpdateAdminUser() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      id: number;
      isActive?: boolean;
      role?: string;
      firstName?: string | null;
      lastName?: string | null;
      onboarded?: boolean;
    }) => {
      const { id, ...body } = input;
      return api.request<{ user: AdminUser }>(`/admin/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
  });
}

export function useDeleteAdminUser() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      api.request<void>(`/admin/users/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
  });
}

export function useBulkSetActive() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { userIds: number[]; isActive: boolean }) =>
      api.request<{ updated: number; isActive: boolean }>('/admin/users/bulk-active', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
  });
}

// ─── Welle 10: User-Status-Workflow + Audit-Log ────────────────────

export type UserStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';

export function useSetUserStatus() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      to,
      reason,
    }: {
      id: number;
      to: UserStatus;
      reason?: string;
    }) =>
      api.request<{
        user: AdminUser;
        fromStatus: string | null;
        toStatus: UserStatus;
      }>(`/admin/users/${id}/status`, {
        method: 'POST',
        body: JSON.stringify({ to, reason }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'audit-log'] });
    },
  });
}

export interface AuditLogEntry {
  id: number;
  actorId: number | null;
  actorEmail: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  metadata: Record<string, unknown>;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

export interface ListAuditParams {
  actorId?: number;
  action?: string;
  targetType?: string;
  targetId?: string;
  since?: Date;
  until?: Date; // Welle 11 #11-3: dateRange
  limit?: number;
  offset?: number;
}

export function useAuditLog(params: ListAuditParams = {}) {
  const { api, user } = useAuth();
  return useQuery({
    queryKey: ['admin', 'audit-log', params],
    queryFn: () => {
      const sp = new URLSearchParams();
      if (params.actorId) sp.set('actorId', String(params.actorId));
      if (params.action) sp.set('action', params.action);
      if (params.targetType) sp.set('targetType', params.targetType);
      if (params.targetId) sp.set('targetId', params.targetId);
      if (params.since) sp.set('since', params.since.toISOString());
      if (params.until) sp.set('until', params.until.toISOString());
      if (params.limit) sp.set('limit', String(params.limit));
      if (params.offset) sp.set('offset', String(params.offset));
      const qs = sp.toString();
      return api.request<{ entries: AuditLogEntry[]; total: number }>(
        `/admin/audit-log${qs ? `?${qs}` : ''}`,
      );
    },
    enabled: user?.role === 'ADMIN',
  });
}

export function useAdminGroups(params: { verified?: boolean; limit?: number } = {}) {
  const { api, user } = useAuth();
  const sp = new URLSearchParams();
  if (params.verified !== undefined) sp.set('verified', String(params.verified));
  if (params.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return useQuery({
    queryKey: ['admin', 'groups', params],
    queryFn: () =>
      api.request<{ groups: AdminGroup[]; total: number }>(
        qs ? `/admin/groups?${qs}` : '/admin/groups',
      ),
    enabled: user?.role === 'ADMIN',
  });
}

export function useVerifyGroup() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: number; isVerified: boolean }) =>
      api.request<{ group: { id: number; isVerified: boolean } }>(
        `/admin/groups/${input.id}/verify`,
        {
          method: 'PATCH',
          body: JSON.stringify({ isVerified: input.isVerified }),
        },
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'groups'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'verifications'] });
    },
  });
}

// ─── Welle 6-02: Verification Queue + Moderation ─────────────

export interface PendingVerification {
  id: number;
  name: string;
  type: string;
  subcategory: string | null;
  description: string | null;
  address: string | null;
  city: string | null;
  postalCode: string | null;
  latitude: number | null;
  longitude: number | null;
  taxId: string | null;
  businessRegistration: string | null;
  coverImage: string | null;
  profileImage: string | null;
  memberCount: number;
  productCount: number;
  createdAt: string;
  createdBy: number | null;
  ownerEmail: string | null;
  ownerName: string | null;
  metadata: unknown;
}

export function usePendingVerifications(limit = 50) {
  const { api, user } = useAuth();
  return useQuery({
    queryKey: ['admin', 'verifications', limit],
    queryFn: () =>
      api.request<{ items: PendingVerification[]; total: number }>(
        `/admin/verifications?limit=${limit}`,
      ),
    enabled: user?.role === 'ADMIN',
  });
}

export function useReviewVerification() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: number; decision: 'approve' | 'reject'; notes?: string }) =>
      api.request<{ group: { id: number; isVerified: boolean; isActive: boolean } }>(
        `/admin/verifications/${input.id}/review`,
        {
          method: 'POST',
          body: JSON.stringify({ decision: input.decision, notes: input.notes }),
        },
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'verifications'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'groups'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
  });
}

export interface AdminProduct {
  id: number;
  name: string;
  category: string;
  priceCents: number;
  isActive: boolean;
  groupId: number;
  groupName: string;
  createdAt: string;
}

export function useAdminProducts(params: { q?: string; isActive?: boolean; limit?: number } = {}) {
  const { api, user } = useAuth();
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.isActive !== undefined) sp.set('isActive', String(params.isActive));
  if (params.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return useQuery({
    queryKey: ['admin', 'products', params],
    queryFn: () =>
      api.request<{ products: AdminProduct[]; total: number }>(
        qs ? `/admin/products?${qs}` : '/admin/products',
      ),
    enabled: user?.role === 'ADMIN',
  });
}

export function useSetProductActive() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: number; isActive: boolean }) =>
      api.request<{ product: { id: number; isActive: boolean } }>(`/admin/products/${input.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: input.isActive }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'products'] }),
  });
}

export function useDeleteAdminProduct() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.request<void>(`/admin/products/${id}`, { method: 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'products'] }),
  });
}

export interface AdminPickup {
  id: number;
  name: string;
  addressStreet: string;
  addressCity: string;
  addressZip: string;
  isActive: boolean;
  groupId: number;
  groupName: string;
  latitude: number;
  longitude: number;
  createdAt: string;
}

export function useAdminPickups(params: { isActive?: boolean; limit?: number } = {}) {
  const { api, user } = useAuth();
  const sp = new URLSearchParams();
  if (params.isActive !== undefined) sp.set('isActive', String(params.isActive));
  if (params.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return useQuery({
    queryKey: ['admin', 'pickups', params],
    queryFn: () =>
      api.request<{ locations: AdminPickup[]; total: number }>(
        qs ? `/admin/pickup-locations?${qs}` : '/admin/pickup-locations',
      ),
    enabled: user?.role === 'ADMIN',
  });
}

export function useSetPickupActive() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: number; isActive: boolean }) =>
      api.request<{ location: { id: number; isActive: boolean } }>(
        `/admin/pickup-locations/${input.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ isActive: input.isActive }),
        },
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'pickups'] }),
  });
}

// ─── Beta Signups (Welle 6 Plan 03) ───────────────────────────

export type BetaSignupStatus = 'PENDING' | 'CONTACTED' | 'CONVERTED' | 'REJECTED';

export interface BetaSignup {
  id: number;
  email: string;
  name: string | null;
  roleInterest: string;
  message: string | null;
  status: BetaSignupStatus;
  createdAt: string;
  updatedAt: string;
}

export function useBetaSignups(params: { status?: BetaSignupStatus; q?: string; limit?: number } = {}) {
  const { api, user } = useAuth();
  const sp = new URLSearchParams();
  if (params.status) sp.set('status', params.status);
  if (params.q) sp.set('q', params.q);
  if (params.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return useQuery({
    queryKey: ['admin', 'beta-signups', params],
    queryFn: () =>
      api.request<{ signups: BetaSignup[]; total: number }>(
        qs ? `/admin/beta-signups?${qs}` : '/admin/beta-signups',
      ),
    enabled: user?.role === 'ADMIN',
  });
}

export function useUpdateBetaSignup() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: number; status: BetaSignupStatus }) =>
      api.request<{ signup: BetaSignup }>(`/admin/beta-signups/${input.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: input.status }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'beta-signups'] }),
  });
}

export function betaSignupsToCsv(signups: BetaSignup[]): string {
  const header = ['id', 'email', 'name', 'roleInterest', 'status', 'message', 'createdAt'];
  const rows = signups.map((s) =>
    [
      s.id,
      s.email,
      s.name ?? '',
      s.roleInterest,
      s.status,
      (s.message ?? '').replace(/"/g, '""'),
      s.createdAt,
    ]
      .map((v) => `"${String(v)}"`)
      .join(','),
  );
  return [header.join(','), ...rows].join('\n');
}

// ─── Platform Settings + Media (Welle 6 Plan 03) ─────────────

export interface PlatformSettings {
  maintenanceMode: boolean;
  betaSignupActive: boolean;
  defaultProducerRadiusKm: number;
  welcomeMessage: string;
}

export function usePlatformSettings() {
  const { api, user } = useAuth();
  return useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: () => api.request<PlatformSettings>('/admin/settings'),
    enabled: user?.role === 'ADMIN',
  });
}

export function useUpdatePlatformSettings() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<PlatformSettings>) =>
      api.request<PlatformSettings>('/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'settings'] }),
  });
}

export interface MediaAsset {
  id: number;
  filename: string;
  originalName: string | null;
  mime: string;
  sizeBytes: number;
  bucket: string;
  ownerId: number | null;
  createdAt: string;
  url: string;
}

export function useAdminMedia(params: { bucket?: string; limit?: number } = {}) {
  const { api, user } = useAuth();
  const sp = new URLSearchParams();
  if (params.bucket) sp.set('bucket', params.bucket);
  if (params.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return useQuery({
    queryKey: ['admin', 'media', params],
    queryFn: () =>
      api.request<{ media: MediaAsset[]; total: number }>(
        qs ? `/admin/media?${qs}` : '/admin/media',
      ),
    enabled: user?.role === 'ADMIN',
  });
}

export function useUploadMedia() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { filename: string; dataBase64: string; bucket?: string }) =>
      api.request<{ media: MediaAsset }>('/admin/media', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'media'] }),
  });
}

export function useDeleteMedia() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.request<void>(`/admin/media/${id}`, { method: 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'media'] }),
  });
}

/** Read file as base64 (no data-url prefix) */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const b64 = result.includes(',') ? result.split(',')[1]! : result;
      resolve(b64);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

