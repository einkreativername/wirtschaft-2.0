/**
 * Notification Hooks (Welle 8 Plan 02)
 *
 * Polling 10s für unreadCount, 30s für Liste.
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './auth-context';

export interface Notification {
  id: number;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  icon: string | null;
  readAt: string | null;
  createdAt: string;
}

export function useUnreadCount() {
  const { api, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['notifications-unread'],
    queryFn: () => api.request<{ count: number }>('/notifications/unread-count'),
    enabled: isAuthenticated,
    refetchInterval: 10_000, // 10s polling
  });
}

export function useNotifications(page = 1, onlyUnread = false) {
  const { api, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['notifications', page, onlyUnread],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page) });
      if (onlyUnread) params.set('unread', 'true');
      return api.request<{ items: Notification[]; page: number; limit: number }>(`/notifications?${params}`);
    },
    enabled: isAuthenticated,
    refetchInterval: 30_000,
  });
}

export function useMarkRead() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.request(`/notifications/${id}/read`, { method: 'PATCH' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });
}

export function useMarkAllRead() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.request('/notifications/mark-all-read', { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });
}
