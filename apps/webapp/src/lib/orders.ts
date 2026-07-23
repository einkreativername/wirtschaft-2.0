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
  const { api } = useAuth();
  return useQuery({
    queryKey: ['orders', statusFilter],
    queryFn: () => {
      const url = new URLSearchParams();
      if (statusFilter) url.set('status', statusFilter);
      return api.request<{ orders: OrderSummary[] }>(`/orders?${url.toString()}`);
    },
    refetchInterval: 10_000,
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
