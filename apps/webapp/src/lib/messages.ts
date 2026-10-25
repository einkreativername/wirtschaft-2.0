/**
 * Messages Hooks (Welle 8 Plan 01)
 *
 * Polling-basiert (10s) — WebSocket kommt in Welle 9.
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './auth-context';

export interface MessageThread {
  id: number;
  userAId: number;
  userBId: number;
  lastMessageAt: string;
  lastMessagePreview: string | null;
  unreadCount: number;
  otherUser: {
    id: number;
    firstName: string | null;
    lastName: string | null;
    email: string;
  };
}

export interface Message {
  id: number;
  threadId: number;
  senderId: number;
  body: string;
  createdAt: string;
  readAt: string | null;
}

export function useThreads() {
  const { api, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['threads'],
    queryFn: () => api.request<{ threads: MessageThread[] }>('/messages/threads'),
    enabled: isAuthenticated,
    refetchInterval: 10_000, // Welle 8-01: Polling alle 10s
  });
}

export function useThreadMessages(threadId: number | null) {
  const { api } = useAuth();
  return useQuery({
    queryKey: ['thread-messages', threadId],
    queryFn: () => api.request<{ messages: Message[]; thread: MessageThread }>(`/messages/threads/${threadId}/messages`),
    enabled: !!threadId,
    refetchInterval: 10_000,
  });
}

export function useSendMessage() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { recipientId: number; body: string; subject?: string; threadId?: number }) =>
      api.request<{ message: Message }>('/messages', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['threads'] });
      if (vars.threadId) {
        qc.invalidateQueries({ queryKey: ['thread-messages', vars.threadId] });
      }
    },
  });
}

export function useMarkThreadRead() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (threadId: number) =>
      api.request(`/messages/threads/${threadId}/read`, { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['threads'] });
    },
  });
}

export function useDeleteMessage() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (messageId: number) => api.request(`/messages/${messageId}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['threads'] });
      qc.invalidateQueries({ queryKey: ['thread-messages'] });
    },
  });
}
