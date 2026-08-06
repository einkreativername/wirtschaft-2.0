/**
 * Search-Service (Welle 5 Plan 03)
 *
 * Volltext-Suche über Groups + Products mit:
 * - pg_trgm similarity (Tippfehler-tolerant, "apfl" → "Apfel")
 * - ILIKE als Fallback
 * - Filter: subcategory, verified, geo-distance
 * - Sort: relevance (default) | distance | name | newest
 */
import { dbRead } from '../../db/client.js';
import { groups, products } from '../../db/schema.js';
import { and, eq, sql, or, ilike, desc, asc } from 'drizzle-orm';
import { z } from 'zod';
import { geoService } from '../geo/geoService.js';
import { escapeLikePattern } from '../../lib/sql.js';
import { createCache } from '../../lib/cache.js';

export const searchSchema = z.object({
  q: z.string().optional(),
  type: z.enum(['all', 'groups', 'products']).default('all'),
  subcategory: z.string().optional(),
  verified: z.boolean().default(false),
  lat: z.number().optional(),
  lng: z.number().optional(),
  radiusKm: z.number().min(1).max(500).optional(),
  sortBy: z.enum(['distance', 'name', 'newest', 'relevance']).default('relevance'),
  limit: z.number().min(1).max(100).default(20),
  offset: z.number().min(0).default(0),
});

export type SearchOptions = z.infer<typeof searchSchema>;

export interface SearchResult {
  groups: Array<{
    id: number;
    name: string;
    type: string;
    subcategory: string | null;
    description: string | null;
    isVerified: boolean;
    distanceKm: number | null;
    rank: number;
  }>;
  products: Array<{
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
  }>;
  totalGroups: number;
  totalProducts: number;
  query: string | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- Drizzle sql generic column
function similarityExpr(col: any, q: string) {
  // pg_trgm similarity (0-1). Requires pg_trgm extension.
  return sql<number>`similarity(${col}, ${q})`.as('rank');
}

export async function search(opts: SearchOptions): Promise<SearchResult> {
  const query = opts.q?.trim() || null;
  const type = opts.type ?? 'all';
  const subcategory = opts.subcategory ?? '';
  const verified = opts.verified ? '1' : '0';
  const lat = opts.lat?.toFixed(2) ?? '';
  const lng = opts.lng?.toFixed(2) ?? '';
  const radiusKm = opts.radiusKm ?? '';
  const sortBy = opts.sortBy ?? 'relevance';
  const limit = opts.limit ?? 20;
  const offset = opts.offset ?? 0;

  // Cache-Key: query + alle Filter (30s TTL — search ändert sich öfter)
  const cacheKey = `search:${query ?? ''}:${type}:${subcategory}:${verified}:${lat}:${lng}:${radiusKm}:${sortBy}:${limit}:${offset}`;
  const cache = createCache<SearchResult>({ key: cacheKey, ttl: 30 });
  const cached = await cache.get();
  if (cached) return cached;

  const includeGroups = type === 'all' || type === 'groups';
  const includeProducts = type === 'all' || type === 'products';

  // Pass `undefined` (not null) so SearchOptions.q?: string | undefined is satisfied
  const q = query ?? undefined;
  const groupResult = includeGroups ? await searchGroups({ ...opts, q }) : { items: [], total: 0 };
  const productResult = includeProducts ? await searchProducts({ ...opts, q }) : { items: [], total: 0 };

  const result: SearchResult = {
    groups: groupResult.items,
    products: productResult.items,
    totalGroups: groupResult.total,
    totalProducts: productResult.total,
    query,
  };
  await cache.set(result);
  return result;
}

export async function searchGroups(opts: SearchOptions): Promise<{ items: SearchResult['groups']; total: number }> {
  const q = opts.q;
  const limit = opts.limit ?? 20;
  const offset = opts.offset ?? 0;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Drizzle condition union type
  const conditions: any[] = [sql`${groups.deletedAt} IS NULL`];
  if (opts.subcategory) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Drizzle subcategory enum cast
    conditions.push(eq(groups.subcategory, opts.subcategory as any));
  }
  if (opts.verified) conditions.push(eq(groups.isVerified, true));
  if (q) {
    const likeQ = `%${escapeLikePattern(q)}%`;
    conditions.push(or(
      ilike(groups.name, likeQ),
      ilike(groups.description, likeQ),
    ));
  }
  const where = and(...conditions);

  const rows = await dbRead.select({
    id: groups.id,
    name: groups.name,
    type: groups.type,
    subcategory: groups.subcategory,
    description: groups.description,
    isVerified: groups.isVerified,
    latitude: groups.latitude,
    longitude: groups.longitude,
    createdAt: groups.createdAt,
    rank: q ? similarityExpr(groups.name, q) : sql<number>`0`.as('rank'),
  })
    .from(groups)
    .where(where)
    .orderBy(q ? desc(sql`rank`) : asc(groups.name))
    .limit(limit * 2)  // fetch extra for distance-filter
    .offset(offset);

  // Geo-distance filter + sort
  let items = rows.map((g) => {
    const dist = (opts.lat != null && opts.lng != null && g.latitude != null && g.longitude != null)
      ? geoService.haversineDistance(opts.lat, opts.lng, Number(g.latitude), Number(g.longitude))
      : null;
    return {
      id: g.id,
      name: g.name,
      type: g.type,
      subcategory: g.subcategory,
      description: g.description,
      isVerified: g.isVerified ?? false,
      distanceKm: dist,
      rank: Number(g.rank),
    };
  });

  if (opts.radiusKm != null && opts.lat != null) {
    const radius = opts.radiusKm;
    items = items.filter((g) => g.distanceKm == null || g.distanceKm <= radius);
  }
  if (opts.sortBy === 'distance' && opts.lat != null) {
    items.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
  }
  items = items.slice(0, limit);

  return { items, total: rows.length };
}

export async function searchProducts(opts: SearchOptions): Promise<{ items: SearchResult['products']; total: number }> {
  const q = opts.q;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Drizzle condition union type
  const conditions: any[] = [sql`${products.deletedAt} IS NULL`, eq(products.isActive, true)];
  if (q) {
    const likeQ = `%${escapeLikePattern(q)}%`;
    conditions.push(or(
      ilike(products.name, likeQ),
      ilike(products.description, likeQ),
    ));
  }
  const where = and(...conditions);
  const limit = opts.limit ?? 20;
  const offset = opts.offset ?? 0;

  const rows = await dbRead.select({
    id: products.id,
    name: products.name,
    description: products.description,
    category: products.category,
    priceCents: products.priceCents,
    unit: products.unit,
    groupId: products.groupId,
    groupName: groups.name,
    groupLat: groups.latitude,
    groupLng: groups.longitude,
    createdAt: products.createdAt,
    rank: q ? similarityExpr(products.name, q) : sql<number>`0`.as('rank'),
  })
    .from(products)
    .innerJoin(groups, eq(groups.id, products.groupId))
    .where(where)
    .orderBy(q ? desc(sql`rank`) : asc(products.name))
    .limit(limit * 2)
    .offset(offset);

  let items = rows.map((p) => {
    const dist = (opts.lat != null && opts.lng != null && p.groupLat != null && p.groupLng != null)
      ? geoService.haversineDistance(opts.lat, opts.lng, Number(p.groupLat), Number(p.groupLng))
      : null;
    return {
      id: p.id,
      name: p.name,
      description: p.description,
      category: p.category,
      priceCents: p.priceCents,
      unit: p.unit,
      groupId: p.groupId,
      groupName: p.groupName,
      distanceKm: dist,
      rank: Number(p.rank),
    };
  });

  if (opts.radiusKm != null && opts.lat != null) {
    const radius = opts.radiusKm;
    items = items.filter((p) => p.distanceKm == null || p.distanceKm <= radius);
  }
  if (opts.sortBy === 'distance' && opts.lat != null) {
    items.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
  } else if (opts.sortBy === 'newest') {
    items.sort((a, b) => Number(b.id) - Number(a.id));
  }
  items = items.slice(0, limit);

  return { items, total: rows.length };
}

/**
 * Auto-Complete Suggestions
 * - Returns top-N group/product names matching the prefix
 * - Used for search-input dropdown
 */
export async function getSuggestions(query: string, limit = 10): Promise<string[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const likeQ = `%${escapeLikePattern(q)}%`;

  const groupSuggestions = await dbRead.select({ name: groups.name })
    .from(groups)
    .where(and(sql`${groups.deletedAt} IS NULL`, ilike(groups.name, likeQ)))
    .limit(limit);

  const productSuggestions = await dbRead.select({ name: products.name })
    .from(products)
    .where(and(sql`${products.deletedAt} IS NULL`, ilike(products.name, likeQ)))
    .limit(limit);

  const combined = [...groupSuggestions, ...productSuggestions].map((s) => s.name);
  return Array.from(new Set(combined)).slice(0, limit);
}
