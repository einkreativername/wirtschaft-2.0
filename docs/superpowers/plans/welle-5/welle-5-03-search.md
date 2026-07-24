# Welle 5 Plan 03: Search-Page mit Volltext + Filter + Sort

> **Status:** ✅ DONE (2026-07-24, commit 750c62b2) | **Repo:** wirtschaft-2.0/apps/server + apps/webapp | **Aufwand:** 1 Tag | **Priorität:** medium
> **Spec:** (zu erstellen in `docs/superpowers/specs/2026-07-24--search.md`)
> **Issue-Reference:** #S.1, #S.2 in `backlog-addendum.md`
> **Plan-Refresh:** 2026-07-24 — komplett neu für Monorepo+Group-Architektur. Basiert auf pg_trgm-Extension (Welle 1), TanStack-Query-Debounce, URL-Sync.

## Goal

Volltext-Suche über Groups (Name, Description) + Products (Name, Description) + Auto-Complete. Filter (Subcategory, Verified, Distance), Sort (Distance, Name, Newest), URL-Sync für Shareable-Searches.

## Architektur (Soll)

```
apps/server/src/
├── modules/search/
│   ├── searchService.ts              # Volltext-Suche (pg_trgm + ILIKE-Fallback)
│   ├── searchSuggestionsService.ts   # Auto-Complete (Top-10 nach Häufigkeit)
│   └── __tests__/searchService.test.ts
├── routes/
│   └── search.ts                     # /search, /search/suggestions, /search/filters
└── db/schema.ts                      # searchVector (tsvector) Spalten (optional, Welle 8)

apps/webapp/src/
├── pages/search/SearchPage.tsx       # useQuery + URL-Sync + Result-List
├── components/search/
│   ├── SearchInput.tsx               # debounced input mit Material-Symbol search-Icon
│   ├── Suggestions.tsx               # Auto-Complete-Dropdown
│   ├── FilterPanel.tsx               # Subcategory-Chips + Verified-Toggle + Sort-Dropdown
│   └── ResultCard.tsx                # Group- oder Product-Card (polymorph)
```

**Wichtiger DB-Setup (bereits in Welle 1):**
- Extension `pg_trgm` ist aktiviert (siehe Migration 0001_users.sql)
- Index `idx_groups_name_trgm` auf `lower(name) gin (gin_trgm_ops)` — falls noch nicht da, in dieser Welle hinzufügen
- Index `idx_products_name_trgm` analog

## Task 1: searchService (Backend) (TDD: 5 Tests)

**Files:**
- Create: `apps/server/src/modules/search/searchService.ts`
- Create: `apps/server/src/modules/search/__tests__/searchService.test.ts`
- Create: `apps/server/migrations/0010_search_indexes.sql` (trgm-Indizes)

**Migration 0010:**
```sql
-- pg_trgm-Indizes für Volltext-Suche (Welle 5 Plan 03)
CREATE INDEX IF NOT EXISTS idx_groups_name_trgm ON wirtschaft2.groups USING gin (lower(name) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_groups_description_trgm ON wirtschaft2.groups USING gin (lower(description) gin_trgm_ops) WHERE description IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON wirtschaft2.products USING gin (lower(name) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_description_trgm ON wirtschaft2.products USING gin (lower(description) gin_trgm_ops) WHERE description IS NOT NULL;
```

**searchService.ts (Soll):**
```typescript
import { db } from '@/db';
import { groups, products } from '@/db/schema';
import { sql, and, eq, isNull, or, ilike, type SQL } from 'drizzle-orm';
import { z } from 'zod';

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
    id: string;
    name: string;
    type: string;
    subcategory: string | null;
    description: string | null;
    isVerified: boolean;
    distanceKm: number | null;
    rank: number; // similarity-score
  }>;
  products: Array<{
    id: string;
    name: string;
    description: string | null;
    category: string;
    priceCents: number;
    unit: string;
    groupId: string;
    groupName: string;
    distanceKm: number | null;
    rank: number;
  }>;
  totalGroups: number;
  totalProducts: number;
  query: string | null;
}

export async function search(opts: SearchOptions): Promise<SearchResult> {
  const query = opts.q?.trim() || null;
  const similarity = (col: SQL) => query ? sql`similarity(${col}, ${query})` : sql`0`;

  // GROUP-Query
  const groupWhere = and(
    isNull(groups.deletedAt),
    opts.subcategory ? eq(groups.subcategory, opts.subcategory) : undefined,
    opts.verified ? eq(groups.isVerified, true) : undefined,
    query ? or(
      ilike(groups.name, `%${query}%`),
      sql`${groups.name} % ${query}`, // trgm-similarity match
      ilike(groups.description, `%${query}%`),
    ) : undefined,
  );

  const groupsResult = await db.select({
    id: groups.id,
    name: groups.name,
    type: groups.type,
    subcategory: groups.subcategory,
    description: groups.description,
    isVerified: groups.isVerified,
    latitude: groups.latitude,
    longitude: groups.longitude,
    rank: similarity(groups.name).as('rank'),
  })
    .from(groups)
    .where(groupWhere)
    .orderBy(sql`rank DESC, ${groups.name} ASC`)
    .limit(opts.limit)
    .offset(opts.offset);

  // PRODUCT-Query (analog)
  // ... siehe Code

  return {
    groups: groupsResult.map((g) => ({
      id: g.id,
      name: g.name,
      type: g.type,
      subcategory: g.subcategory,
      description: g.description,
      isVerified: g.isVerified ?? false,
      distanceKm: null, // TODO: Haversine wenn lat/lng gegeben
      rank: Number(g.rank),
    })),
    products: [], // siehe Code
    totalGroups: 0,
    totalProducts: 0,
    query,
  };
}
```

**TDD Tests (5):**
- search: leerer Query → returns empty result mit `query: null`
- search: "apfel" → findet Group mit Name "Apfelhof" + Product mit Name "Apfel"
- search: subcategory + verified filter → schränkt korrekt ein
- search: trigram-match für Tippfehler ("apfl" findet "Apfel")
- search: sortBy=distance (mit lat/lng) → korrekt sortiert

## Task 2: searchSuggestions (Auto-Complete) (TDD: 3 Tests)

**Files:**
- Create: `apps/server/src/modules/search/searchSuggestionsService.ts`
- Create: `apps/server/src/modules/search/__tests__/searchSuggestionsService.test.ts`

**searchSuggestionsService.ts (Soll):**
```typescript
import { db } from '@/db';
import { groups, products } from '@/db/schema';
import { sql, and, isNull, unionAll } from 'drizzle-orm';

export async function getSuggestions(query: string, limit = 10): Promise<string[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  // UNION: Top-Group-Names + Top-Product-Names mit trigram-similarity
  const groupSuggestions = db.select({ name: groups.name, rank: sql`similarity(${groups.name}, ${q})` })
    .from(groups)
    .where(and(isNull(groups.deletedAt), sql`${groups.name} % ${q}`))
    .orderBy(sql`rank DESC`)
    .limit(limit);

  const productSuggestions = db.select({ name: products.name, rank: sql`similarity(${products.name}, ${q})` })
    .from(products)
    .where(and(isNull(products.deletedAt), sql`${products.name} % ${q}`))
    .orderBy(sql`rank DESC`)
    .limit(limit);

  // Combine + dedupe
  const combined = [...(await groupSuggestions), ...(await productSuggestions)]
    .sort((a, b) => Number(b.rank) - Number(a.rank))
    .map((s) => s.name);
  return Array.from(new Set(combined)).slice(0, limit);
}
```

**TDD Tests (3):**
- getSuggestions: query.length < 2 → returns []
- getSuggestions: "apf" → returns ["Apfel", "Apfelhof", "Apfelsaft"]
- getSuggestions: 5 Groups + 5 Products mit ähnlichem Name → dedupliziert zu top-10

## Task 3: API-Routes (TDD: 3 Tests)

**Files:**
- Create: `apps/server/src/routes/search.ts`
- Modify: `apps/server/src/app.ts` (mount /search)

**search.ts (Soll):**
```typescript
import { Router } from 'express';
import { search, searchSchema } from '@/modules/search/searchService';
import { getSuggestions } from '@/modules/search/searchSuggestionsService';

export const searchRouter = Router();

searchRouter.get('/search', async (req, res) => {
  const opts = searchSchema.parse({
    q: req.query.q,
    type: req.query.type,
    subcategory: req.query.subcategory,
    verified: req.query.verified === 'true',
    lat: req.query.lat ? Number(req.query.lat) : undefined,
    lng: req.query.lng ? Number(req.query.lng) : undefined,
    radiusKm: req.query.radiusKm ? Number(req.query.radiusKm) : undefined,
    sortBy: req.query.sortBy,
    limit: req.query.limit ? Number(req.query.limit) : undefined,
    offset: req.query.offset ? Number(req.query.offset) : undefined,
  });
  const result = await search(opts);
  res.json(result);
});

searchRouter.get('/search/suggestions', async (req, res) => {
  const q = String(req.query.q ?? '');
  const limit = req.query.limit ? Number(req.query.limit) : 10;
  const suggestions = await getSuggestions(q, limit);
  res.json({ suggestions });
});
```

**TDD Tests (3):**
- GET /search?q=apfel → 200 + result mit groups/products
- GET /search?q=<2-chars → 200 + leeres result
- GET /search/suggestions?q=apf → 200 + Array mit max-10 suggestions

## Task 4: SearchPage (Webapp) ✅ TODO

**Files:**
- Create: `apps/webapp/src/pages/search/SearchPage.tsx`
- Create: `apps/webapp/src/pages/search/__tests__/SearchPage.test.tsx`

**SearchPage.tsx (Soll):**
```typescript
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet } from '@/lib/api';
import { SearchInput } from '@/components/search/SearchInput';
import { FilterPanel } from '@/components/search/FilterPanel';
import { ResultCard } from '@/components/search/ResultCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useTranslation } from 'react-i18next';

const PAGE_SIZE = 20;

export function SearchPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [filters, setFilters] = useState({
    type: (params.get('type') ?? 'all') as 'all' | 'groups' | 'products',
    subcategory: params.get('subcategory') ?? undefined,
    verified: params.get('verified') === 'true',
    sortBy: (params.get('sortBy') ?? 'relevance') as 'distance' | 'name' | 'newest' | 'relevance',
  });
  const [page, setPage] = useState(Number(params.get('page') ?? '0'));
  const queryClient = useQueryClient();

  // Debounced search
  const [debouncedQuery] = useDebounce(query, 250);

  const { data, isLoading } = useQuery({
    queryKey: ['search', { q: debouncedQuery, ...filters, page }],
    queryFn: () => {
      const url = new URLSearchParams({
        ...(debouncedQuery ? { q: debouncedQuery } : {}),
        ...filters,
        verified: String(filters.verified),
        page: String(page * PAGE_SIZE),
        limit: String(PAGE_SIZE),
      });
      return apiGet<SearchResult>(`/search?${url.toString()}`);
    },
  });

  // URL-Sync
  useEffect(() => {
    const newParams = new URLSearchParams();
    if (query) newParams.set('q', query);
    if (filters.type !== 'all') newParams.set('type', filters.type);
    if (filters.subcategory) newParams.set('subcategory', filters.subcategory);
    if (filters.verified) newParams.set('verified', 'true');
    if (filters.sortBy !== 'relevance') newParams.set('sortBy', filters.sortBy);
    if (page > 0) newParams.set('page', String(page));
    setParams(newParams, { replace: true });
  }, [query, filters, page, setParams]);

  return (
    <div className="container mx-auto px-4 py-8">
      <SearchInput value={query} onChange={setQuery} />

      <div className="grid lg:grid-cols-4 gap-6 mt-6">
        <aside>
          <FilterPanel filters={filters} onChange={setFilters} />
        </aside>

        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-32" />)}
            </div>
          ) : data && (data.groups.length + data.products.length) === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              {t('search.noResults', { query })}
            </div>
          ) : (
            <>
              <p className="text-sm text-muted-foreground mb-4">
                {data ? `${data.totalGroups + data.totalProducts} Ergebnisse` : ''}
              </p>
              <div className="space-y-3">
                {data?.groups.map((g) => <ResultCard key={g.id} type="group" data={g} />)}
                {data?.products.map((p) => <ResultCard key={p.id} type="product" data={p} />)}
              </div>
              {(data?.totalGroups ?? 0) + (data?.totalProducts ?? 0) > (page + 1) * PAGE_SIZE && (
                <Button onClick={() => setPage((p) => p + 1)} className="w-full mt-4">
                  Mehr laden
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// useDebounce-Hook
function useDebounce<T>(value: T, delay: number): [T] {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return [debounced];
}
```

**TDD Tests (4):**
- SearchPage: empty query → no API-Call (disabled)
- SearchPage: query="apfel" → debounced 250ms → API-Call
- SearchPage: filter change → URL-Updates
- SearchPage: result-list shows groups + products

## Task 5: SearchInput + Suggestions (TDD: 3 Tests)

**Files:**
- Create: `apps/webapp/src/components/search/SearchInput.tsx`
- Create: `apps/webapp/src/components/search/Suggestions.tsx`
- Create: `apps/webapp/src/components/search/__tests__/SearchInput.test.tsx`

**SearchInput.tsx (Soll):**
```typescript
import { useState, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/icons';
import { Suggestions } from './Suggestions';
import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api';
import { useDebounce } from '@/hooks/useDebounce';

export function SearchInput({ value, onChange, onSelect }: {
  value: string;
  onChange: (v: string) => void;
  onSelect?: (v: string) => void;
}) {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [debounced] = useDebounce(value, 200);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: suggestions } = useQuery({
    queryKey: ['search-suggestions', debounced],
    queryFn: () => apiGet<{ suggestions: string[] }>(`/search/suggestions?q=${encodeURIComponent(debounced)}`),
    enabled: debounced.length >= 2,
  });

  return (
    <div className="relative">
      <div className="relative">
        <Icon name="search" size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          onKeyDown={(e) => { if (e.key === 'Escape') setShowSuggestions(false); }}
          placeholder="Suche nach Produkten, Erzeugern, Kategorien..."
          className="pl-10 h-12 text-lg"
          data-testid="search-input"
        />
      </div>
      {showSuggestions && suggestions?.suggestions && suggestions.suggestions.length > 0 && (
        <Suggestions
          items={suggestions.suggestions}
          onSelect={(s) => { onChange(s); onSelect?.(s); setShowSuggestions(false); }}
        />
      )}
    </div>
  );
}
```

**Suggestions.tsx (Soll):**
```typescript
import { motion } from 'motion/react';

export function Suggestions({ items, onSelect }: { items: string[]; onSelect: (s: string) => void }) {
  return (
    <motion.ul
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className="absolute top-full inset-x-0 mt-1 bg-background border rounded-md shadow-lg z-20 max-h-64 overflow-y-auto"
    >
      {items.map((item) => (
        <li key={item}>
          <button
            onClick={() => onSelect(item)}
            className="w-full text-left px-4 py-2 hover:bg-accent transition-colors"
          >
            {item}
          </button>
        </li>
      ))}
    </motion.ul>
  );
}
```

**TDD Tests (3):**
- SearchInput: empty input → no suggestions fetched
- SearchInput: 2+ chars → fetches /search/suggestions
- Suggestions: click on item → calls onSelect

## Task 6: FilterPanel + ResultCard (TDD: 2 Tests)

**Files:**
- Create: `apps/webapp/src/components/search/FilterPanel.tsx`
- Create: `apps/webapp/src/components/search/ResultCard.tsx`

**FilterPanel.tsx (Soll):**
- Type-Toggle (Alle / Groups / Products)
- Subcategory-Select
- Verified-Checkbox
- Sort-Select (Relevance / Distance / Name / Newest)

**ResultCard.tsx (Soll):**
- Polymorph: type="group" vs type="product"
- Group-Card: Name, Type, Subcategory, Verified-Badge, Description-Auszug
- Product-Card: Name, Category, Price, Group-Name, Description-Auszug
- Hover-Lift (`whileHover={{ y: -2 }}`)
- Click navigiert zu `/groups/:id` oder `/products/:id`

## Definition of Done

- [ ] Migration 0010 (trgm-Indizes) ausgeführt
- [ ] searchService mit pg_trgm + ILIKE-Fallback (5 Tests)
- [ ] searchSuggestionsService (3 Tests)
- [ ] API-Routes: GET /search, /search/suggestions (3 Tests)
- [ ] SearchPage mit URL-Sync, Debounce, Filter, Pagination
- [ ] SearchInput mit Auto-Complete
- [ ] FilterPanel mit Subcategory + Verified + Sort
- [ ] ResultCard (polymorph)
- [ ] i18n-Keys für `search.*` (de + en)
- [ ] Tests: ≥ 75% Coverage
- [ ] All Quality-Gates: typecheck + lint + test + build PASSED

## Backlog-Reference

`docs/superpowers/issues/backlog-addendum.md` (zu erweitern):
- #S.1 SearchService + Indizes (TODO)
- #S.2 SearchPage + SearchInput + FilterPanel (TODO)

## Out-of-Scope (für später)

- **ElasticSearch/Solr-Integration:** Erst bei >1000 Groups/Products
- **Search-Analytics (welche Queries werden gestellt):** Welle 6
- **ML-basierte Recommendations:** 2027
