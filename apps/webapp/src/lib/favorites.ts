/**
 * Favorites Hooks (Welle 7 Plan 03)
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './auth-context';
import { PlausibleEvent } from './plausible';

export type FavoriteTarget = 'group' | 'product';

export interface FavoriteItem {
  id: number;
  targetType: FavoriteTarget;
  targetId: number;
  createdAt: string;
  name?: string;
  description?: string | null;
  imageUrl?: string | null;
  priceCents?: number;
  unit?: string;
  groupName?: string;
}

export function useFavorites(targetType?: FavoriteTarget, page = 1) {
  const { api, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['favorites', targetType, page],
    enabled: isAuthenticated,
    queryFn: () => {
      const url = new URLSearchParams();
      if (targetType) url.set('type', targetType);
      url.set('page', String(page));
      return api.request<{
        groups: FavoriteItem[];
        products: FavoriteItem[];
        totalGroups: number;
        totalProducts: number;
        page: number;
        limit: number;
      }>(`/favorites?${url.toString()}`);
    },
  });
}

export function useToggleFavorite() {
  const { api } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { targetType: FavoriteTarget; targetId: number }) =>
      api.request<{ isFavorited: boolean }>('/favorites', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: (data, vars) => {
      qc.invalidateQueries({ queryKey: ['favorites'] });
      qc.invalidateQueries({ queryKey: ['favorite-status'] });
      // Plausible tracking (only when adding, not removing)
      if (data.isFavorited) {
        PlausibleEvent.favoriteAdded(vars.targetType, vars.targetId);
      }
    },
  });
}

export function useFavoriteStatus(targetType: FavoriteTarget, targetIds: number[]) {
  const { api, isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['favorite-status', targetType, targetIds],
    queryFn: () => {
      const url = new URLSearchParams({ type: targetType, ids: targetIds.join(',') });
      return api.request<{ favorited: number[] }>(`/favorites/status?${url.toString()}`);
    },
    enabled: isAuthenticated && targetIds.length > 0,
  });
}
