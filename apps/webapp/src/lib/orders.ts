import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './auth-context';

export interface OrderSummary {
  id: number;
  groupId: number;
  groupName: string;
  status: string;
  totalCents: number;
  itemCount: number;
  createdAt: string;
}

export interface ProducerOrderSummary {
  id: number;
  consumerId: number;
  consumerName: string;
  status: string;
  totalCents: number;
  itemCount: number;
  createdAt: string;
}

export interface OrderDetail extends OrderSummary {
  consumerId: number;
  subtotalCents: number;
  platformFeeCents: number;
  currency: string;
  stripePaymentIntentId: string | null;
  billingAddress: {
    name: string;
    street: string;
    city: string;
    zip: string;
    country: string;
  };
  notes?: string;
  confirmedAt?: string;
  completedAt?: string;
  canceledAt?: string;
  /**
   * Welle 7 Plan 04: Status-Übergänge mit Zeitstempel.
   * Falls leer/fehlend → Fallback auf createdAt/confirmedAt/completedAt/canceledAt.
   */
  statusHistory?: Array<{ status: string; event: string; createdAt: string }>;
  items: Array<{
    id: number;
    productId: number;
    productName: string;
    quantity: number;
    unitPriceCents: number;
    totalCents: number;
  }>;
}

export function useOrders(statusFilter?: string) {
  const { api, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['orders', statusFilter],
    queryFn: () => {
      const url = new URLSearchParams();
      if (statusFilter) url.set('status', statusFilter);
      return api.request<{ orders: OrderSummary[] }>(`/orders?${url.toString()}`);
    },
    enabled: isAuthenticated,
    refetchInterval: 10_000,
  });
}

export function useProducerOrders(groupId: number, statusFilter?: string) {
  const { api } = useAuth();
  return useQuery({
    queryKey: ['producer-orders', groupId, statusFilter],
    queryFn: () => {
      const url = new URLSearchParams();
      if (statusFilter) url.set('status', statusFilter);
      return api.request<{ orders: ProducerOrderSummary[] }>(`/groups/${groupId}/orders?${url.toString()}`);
    },
    refetchInterval: 10_000,
    enabled: !!groupId,
  });
}

export function useOrder(id: number) {
  const { api } = useAuth();
  return useQuery({
    queryKey: ['order', id],
    queryFn: () => api.request<OrderDetail>(`/orders/${id}`),
    refetchInterval: 10_000,
    enabled: !!id,
  });
}

export function useUpdateOrderStatus() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { orderId: number; event: 'CONFIRM' | 'START_PREPARING' | 'MARK_READY' | 'COMPLETE' | 'CANCEL' | 'REFUND' }) =>
      api.request(`/orders/${input.orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ event: input.event }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['order'] });
      qc.invalidateQueries({ queryKey: ['producer-orders'] });
    },
  });
}

export function useCancelOrder() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.request(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ event: 'CANCEL' }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['order'] });
    },
  });
}

/**
 * W12-14: Header Orders-Icon Counter — number of open (non-terminal) orders.
 * Terminal states: DELIVERED, CANCELLED.
 */
export function useOpenOrdersCount() {
  const q = useOrders();
  if (!q.data) return 0;
  const terminal: ReadonlyArray<string> = ['DELIVERED', 'CANCELLED'];
  return q.data.orders.filter((o) => !terminal.includes(o.status)).length;
}
