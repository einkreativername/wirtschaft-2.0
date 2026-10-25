/**
 * Cart + Checkout Hooks (Welle 5 Plan 04)
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './auth-context';
import { PlausibleEvent } from './plausible';

export interface CartItem {
  id: number;
  productId: number;
  productName: string;
  productImageUrl?: string;
  quantity: number;
  unitPriceCents: number;
  groupId: number;
}

export interface CartData {
  cart: { id: number; status: string } | null;
  items: CartItem[];
  totalCents: number;
}

export function useCart() {
  const { api, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['cart'],
    queryFn: () => api.request<CartData>('/cart'),
    enabled: isAuthenticated,
    staleTime: 30_000,
  });
}

export function useAddToCart() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { productId: number; quantity: number }) =>
      api.request('/cart/items', { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['cart'] });
      // Plausible tracking
      PlausibleEvent.addToCart(vars.productId, 0); // price not available client-side without extra fetch
    },
  });
}

export function useUpdateCartItem() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { itemId: number; quantity: number }) =>
      api.request(`/cart/items/${input.itemId}`, { method: 'PATCH', body: JSON.stringify({ quantity: input.quantity }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cart'] }),
  });
}

export function useRemoveCartItem() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: number) => api.request(`/cart/items/${itemId}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cart'] }),
  });
}

export function useClearCart() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.request('/cart', { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cart'] }),
  });
}

export interface BillingAddress {
  name: string;
  street: string;
  city: string;
  zip: string;
  country: string;
}

export interface CheckoutResult {
  order: {
    id: number;
    consumerId: number;
    groupId: number;
    status: string;
    totalCents: number;
    currency: string;
  };
  paymentIntentClientSecret: string;
}

export function useCheckout() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { billingAddress: BillingAddress; notes?: string }) =>
      api.request<CheckoutResult>('/orders/checkout', { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['cart'] });
      qc.invalidateQueries({ queryKey: ['orders'] });
      // Plausible tracking
      PlausibleEvent.checkoutStarted(data.order.id);
    },
  });
}
