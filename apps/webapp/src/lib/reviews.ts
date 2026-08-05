/**
 * Review-Hooks (Welle 7 Plan 02)
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './auth-context';
import { PlausibleEvent } from './plausible';

const API_BASE = (import.meta.env['VITE_API_BASE'] as string | undefined) ?? 'http://localhost:3001';

export interface ReviewWithUser {
  id: number;
  productId: number;
  userId: number;
  rating: number;
  title: string | null;
  body: string | null;
  createdAt: string;
  userFirstName: string | null;
  userLastName: string | null;
  // Welle 11 #11-8: helpful-count (vom Backend aus LEFT-JOIN mit Aggregate)
  helpfulCount?: number;
  // Welle 11 #11-8: hat der aktuelle User hilfreich markiert?
  votedHelpful?: boolean;
}

export interface ProductRating {
  productId: number;
  reviewCount: number;
  avgRating: number;
  minRating: number | null;
  maxRating: number | null;
  count5: number;
  count4: number;
  count3: number;
  count2: number;
  count1: number;
}

async function publicFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

export function useProductReviews(
  productId: number,
  page = 1,
  limit = 10,
  sort: 'newest' | 'helpful' = 'newest',
) {
  return useQuery({
    queryKey: ['reviews', productId, page, limit, sort],
    queryFn: () => publicFetch<{ items: ReviewWithUser[]; total: number; page: number; limit: number; sort: string }>(
      `/products/${productId}/reviews?page=${page}&limit=${limit}&sort=${sort}`
    ),
  });
}

export function useProductRating(productId: number | null) {
  return useQuery({
    queryKey: ['product-rating', productId],
    queryFn: () => publicFetch<{ rating: ProductRating }>(`/products/${productId as number}/rating`),
    enabled: productId != null,
  });
}

export function useMyReviews(page = 1) {
  const { api } = useAuth();
  return useQuery({
    queryKey: ['my-reviews', page],
    queryFn: () => api.request<{ items: ReviewWithUser[]; page: number; limit: number }>(`/users/me/reviews?page=${page}`),
  });
}

export function useCreateReview() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { productId: number; orderId: number; rating: number; title?: string; body?: string }) =>
      api.request(`/products/${input.productId}/reviews`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['reviews', vars.productId] });
      qc.invalidateQueries({ queryKey: ['product-rating', vars.productId] });
      // Plausible tracking
      PlausibleEvent.reviewCreated(vars.productId, vars.rating);
    },
  });
}

export function useDeleteReview() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reviewId: number) => api.request(`/reviews/${reviewId}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reviews'] });
      qc.invalidateQueries({ queryKey: ['product-rating'] });
      qc.invalidateQueries({ queryKey: ['my-reviews'] });
    },
  });
}

// Welle 11 #11-8: Helpful-Toggle
export function useToggleHelpful() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reviewId: number) =>
      api.request<{ helpful: boolean; count: number }>(`/reviews/${reviewId}/helpful`, {
        method: 'POST',
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['reviews'] });
    },
  });
}
