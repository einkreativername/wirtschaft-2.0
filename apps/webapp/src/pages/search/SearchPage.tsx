/**
 * SearchPage — Hauptseite für Volltext-Suche
 *
 * Layout:
 * - Header: SearchInput (mit Auto-Complete)
 * - Body: FilterPanel (Sidebar) + SearchResults
 * - URL-Sync: ?q=...&type=...&subcategory=...&verified=...&sortBy=...
 */
import { useSearchParams } from 'react-router-dom';
import { useMemo } from 'react';
import { useSearch } from '@/lib/search';
import { SearchInput } from '@/components/search/SearchInput';
import { FilterPanel, type FilterValue } from '@/components/search/FilterPanel';
import { SearchResults } from '@/components/search/SearchResults';
import { Button } from '@/components/ui/button';

function parseFilters(params: URLSearchParams): FilterValue {
  return {
    type: (params.get('type') as FilterValue['type']) || 'all',
    subcategory: params.get('subcategory') ?? undefined,
    verified: params.get('verified') === 'true',
    sortBy: (params.get('sortBy') as FilterValue['sortBy']) || 'relevance',
  };
}

function updateFilters(params: URLSearchParams, next: FilterValue): URLSearchParams {
  const updated = new URLSearchParams(params);
  if (next.type !== 'all') updated.set('type', next.type); else updated.delete('type');
  if (next.subcategory) updated.set('subcategory', next.subcategory); else updated.delete('subcategory');
  if (next.verified) updated.set('verified', 'true'); else updated.delete('verified');
  if (next.sortBy !== 'relevance') updated.set('sortBy', next.sortBy); else updated.delete('sortBy');
  return updated;
}

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const filters = useMemo(() => parseFilters(params), [params]);

  const searchOpts = {
    q: query || undefined,
    type: filters.type,
    subcategory: filters.subcategory,
    verified: filters.verified,
    sortBy: filters.sortBy,
  };
  const { data, isLoading } = useSearch(searchOpts);

  const setQuery = (q: string) => {
    const next = new URLSearchParams(params);
    if (q) next.set('q', q); else next.delete('q');
    setParams(next, { replace: true });
  };

  const setFilters = (next: FilterValue) => {
    setParams(updateFilters(params, next), { replace: true });
  };

  return (
    <div className="container mx-auto px-4 py-6 space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <SearchInput
          initialQuery={query}
          onSubmit={setQuery}
          className="flex-1"
        />
        {query && (
          <Button variant="ghost" size="sm" onClick={() => setQuery('')}>
            Zurücksetzen
          </Button>
        )}
      </div>

      <div className="grid lg:grid-cols-4 gap-4">
        <aside className="lg:col-span-1">
          <FilterPanel value={filters} onChange={setFilters} />
        </aside>

        <div className="lg:col-span-3 space-y-3">
          {query && (
            <p className="text-sm text-muted-foreground" data-testid="search-query-summary">
              {data ? `${data.totalGroups + data.totalProducts} Ergebnisse für „${query}"` : `Suche nach „${query}"…`}
            </p>
          )}
          <SearchResults data={data} isLoading={isLoading} hasQuery={!!query} />
        </div>
      </div>
    </div>
  );
}
