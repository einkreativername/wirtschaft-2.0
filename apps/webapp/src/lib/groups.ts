import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './auth-context';

export interface MyGroup {
  id: number;
  name: string;
  type: string;
  subcategory: string | null;
  isVerified: boolean;
  roleInGroup: 'OWNER' | 'STAFF' | 'MEMBER' | 'VIEWER';
}

export interface GroupMember {
  userId: number;
  roleInGroup: 'OWNER' | 'STAFF' | 'MEMBER' | 'VIEWER';
  joinedAt: string;
  firstName: string | null;
  lastName: string | null;
  email: string;
}

export interface GroupStats {
  revenue30dCents: number;
  orderCount30d: number;
  productCount: number;
  customerCount: number;
  revenueByDay: Array<{ date: string; cents: number }>;
  topProducts: Array<{ productId: number; productName: string; revenueCents: number; quantity: number }>;
}

export function useGroup(id: number | string) {
  const { api } = useAuth();
  return useQuery({
    queryKey: ['group', id],
    queryFn: () => api.request<{ id: number; name: string; type: string; subcategory: string | null; isVerified: boolean }>(`/groups/${id}`),
    enabled: !!id,
  });
}

/**
 * W12-14: Producer-Group-Dropdown Header — eigene Group-Memberships.
 * GET /groups/me → { groups: MyGroup[] }
 */
export function useMyGroups() {
  const { api, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['my-groups'],
    queryFn: () => api.request<{ groups: MyGroup[] }>('/groups/me'),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });
}

export function useGroupMembers(groupId: number | string) {
  const { api } = useAuth();
  return useQuery({
    queryKey: ['group-members', groupId],
    queryFn: () => api.request<{ members: GroupMember[] }>(`/groups/${groupId}/members`),
    enabled: !!groupId,
  });
}

export function useGroupStats(groupId: number | string) {
  const { api } = useAuth();
  return useQuery({
    queryKey: ['group-stats', groupId],
    queryFn: () => api.request<GroupStats>(`/groups/${groupId}/stats`),
    enabled: !!groupId,
  });
}

export function useGroupProducts(groupId: number | string) {
  const { api } = useAuth();
  return useQuery({
    queryKey: ['group-products', groupId],
    queryFn: () => api.request<{ products: Array<{
      id: number; name: string; description: string | null; priceCents: number;
      unit: string; category: string; stockQuantity: number; isActive: boolean;
    }> }>(`/groups/${groupId}/products`).catch(() => ({ products: [] })),
    enabled: !!groupId,
  });
}

export function useUpdateGroup() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { groupId: number; data: Record<string, unknown> }) =>
      api.request(`/groups/${input.groupId}`, { method: 'PATCH', body: JSON.stringify(input.data) }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['group', vars.groupId] });
    },
  });
}

export function useInviteMember() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { groupId: number; email: string }) =>
      api.request(`/groups/${input.groupId}/invite`, { method: 'POST', body: JSON.stringify({ email: input.email }) }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['group-members', vars.groupId] });
    },
  });
}

export function useChangeMemberRole() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { groupId: number; userId: number; role: 'OWNER' | 'STAFF' | 'MEMBER' | 'VIEWER' }) =>
      api.request(`/groups/${input.groupId}/members/role`, {
        method: 'PATCH',
        body: JSON.stringify({ userId: input.userId, role: input.role }),
      }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['group-members', vars.groupId] });
    },
  });
}

export function useRemoveMember() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { groupId: number; userId: number }) =>
      api.request(`/groups/${input.groupId}/members`, {
        method: 'DELETE',
        body: JSON.stringify({ userId: input.userId }),
      }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['group-members', vars.groupId] });
    },
  });
}
