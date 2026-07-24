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
    },
  });
}
