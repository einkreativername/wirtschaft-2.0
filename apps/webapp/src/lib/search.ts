/**
 * Search Hooks (Welle 5 Plan 03)
 *
 * Public endpoints (no auth required):
 * - GET /search?q=...&type=all&subcategory=...&verified=true&lat=...&lng=...&radiusKm=...&sortBy=relevance
 * - GET /search/suggestions?q=...&limit=10
 */
import { useQuery } from '@tanstack/react-query';

const API_BASE = (import.meta.env['VITE_API_BASE'] as string | undefined) ?? 'http://localhost:3001';

export interface SearchGroup {
  id: number;
  name: string;
  type: string;
  subcategory: string | null;
  description: string | null;
  isVerified: boolean;
  distanceKm: number | null;
  rank: number;
}

export interface SearchProduct {
  id: number;
  name: string;
  description: string | null;
  category: string;
  priceCents: number;
  unit: string;
  groupId: number;
  groupName: string;
  distanceKm: number | null;
  rank: number;
}

export interface SearchResult {
  groups: SearchGroup[];
  products: SearchProduct[];
  totalGroups: number;
  totalProducts: number;
  query: string | null;
}

export type SearchType = 'all' | 'groups' | 'products';
export type SearchSortBy = 'relevance' | 'distance' | 'name' | 'newest';

export interface SearchOptions {
  q?: string;
  type?: SearchType;
  subcategory?: string;
  verified?: boolean;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  sortBy?: SearchSortBy;
  limit?: number;
  offset?: number;
}

function buildSearchUrl(opts: SearchOptions): string {
  const url = new URLSearchParams();
  if (opts.q) url.set('q', opts.q);
  if (opts.type) url.set('type', opts.type);
  if (opts.subcategory) url.set('subcategory', opts.subcategory);
  if (opts.verified != null) url.set('verified', String(opts.verified));
  if (opts.lat != null) url.set('lat', String(opts.lat));
  if (opts.lng != null) url.set('lng', String(opts.lng));
  if (opts.radiusKm != null) url.set('radiusKm', String(opts.radiusKm));
  if (opts.sortBy) url.set('sortBy', opts.sortBy);
  if (opts.limit != null) url.set('limit', String(opts.limit));
  if (opts.offset != null) url.set('offset', String(opts.offset));
  return `/search?${url.toString()}`;
}

/**
 * Volltext-Suche über Groups + Products
 */
export function useSearch(opts: SearchOptions) {
  return useQuery({
    queryKey: ['search', opts],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}${buildSearchUrl(opts)}`);
      if (!res.ok) throw new Error('Search failed');
      // Track search (Welle 6-06: Plausible)
      if (opts.q) {
        // Dynamic import avoids loading plausible in test env where window.plausible is undefined
        import('./plausible.js').then((m) => m.PlausibleEvent.search(opts.q!)).catch(() => {});
      }
      return (await res.json()) as SearchResult;
    },
    enabled: opts.q !== undefined, // Trigger auch bei leerem q (alle Listen)
    staleTime: 30_000,
  });
}

/**
 * Auto-Complete Suggestions (Top-N matching names)
 */
export function useSuggestions(query: string, limit = 10) {
  return useQuery({
    queryKey: ['search-suggestions', query, limit],
    queryFn: async () => {
      if (query.trim().length < 2) return { suggestions: [] };
      const res = await fetch(`${API_BASE}/search/suggestions?q=${encodeURIComponent(query)}&limit=${limit}`);
      if (!res.ok) throw new Error('Suggestions failed');
      return (await res.json()) as { suggestions: string[] };
    },
    enabled: query.trim().length >= 2,
    staleTime: 60_000,
  });
}
