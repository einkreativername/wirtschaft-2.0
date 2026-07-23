# Welle 5 Plan 03: Search-Page mit Volltext + Filter

> **Status:** Draft | **Repo:** wirtschaft-webapp | **Aufwand:** 1 Tag
> **Spec:** `docs/superpowers/specs/welle-5/README.md`

## Goal

Erweiterte Suche mit Auto-Complete, Filter-Optionen, Sortierung.

## Task 1: SearchPage

**Files:**
- Create: `src/pages/consumer/SearchPage.tsx`
- Create: `src/pages/consumer/__tests__/SearchPage.test.tsx`
- Create: `src/components/search/SearchInput.tsx`
- Create: `src/components/search/Suggestions.tsx`
- Create: `src/components/search/FilterPanel.tsx`

**SearchPage.tsx (Skizze):**
```tsx
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSearchProducts, useSearchSuggestions, useSearchFilters } from '@/lib/queries/search';
import { SearchInput } from '@/components/search/SearchInput';
import { Suggestions } from '@/components/search/Suggestions';
import { FilterPanel } from '@/components/search/FilterPanel';
import { ProductCard } from '@/components/catalog/ProductCard';
import { Skeleton } from '@/components/ui/skeleton';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [filters, setFilters] = useState({
    category: searchParams.get('category') ?? undefined,
    minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
    maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
    bioOnly: searchParams.get('bio') === 'true',
    sortBy: (searchParams.get('sortBy') ?? 'distance') as 'distance' | 'price' | 'name' | 'newest',
  });

  const { data: products, isLoading } = useSearchProducts({ q: query, ...filters });
  const { data: suggestions } = useSearchSuggestions(query);
  const { data: filterOptions } = useSearchFilters();

  // Sync URL params
  useEffect(() => {
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (filters.category) params.set('category', filters.category);
    // ...
    setSearchParams(params, { replace: true });
  }, [query, filters, setSearchParams]);

  return (
    <div className="container mx-auto px-4 py-8">
      <SearchInput value={query} onChange={setQuery} suggestions={suggestions} />

      <div className="grid lg:grid-cols-4 gap-6 mt-6">
        <aside>
          <FilterPanel filters={filters} onChange={setFilters} options={filterOptions} />
        </aside>

        <div className="lg:col-span-3">
          {isLoading ? (
            <Skeleton className="h-96" />
          ) : (
            <>
              <p className="text-sm text-gray-600 mb-4">{products?.length ?? 0} Ergebnisse</p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {products?.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
```

**SearchInput.tsx (Skizze):**
```tsx
import { useState, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { Suggestions } from './Suggestions';
import { useDebounce } from '@/hooks/useDebounce';

export function SearchInput({ value, onChange, suggestions }: { value: string; onChange: (v: string) => void; suggestions?: string[] }) {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debouncedValue = useDebounce(value, 200);

  return (
    <div className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          placeholder="Suche nach Produkten, Produzenten, Kategorien..."
          className="pl-10 h-12 text-lg"
        />
      </div>
      {showSuggestions && suggestions && suggestions.length > 0 && (
        <Suggestions items={suggestions} onSelect={(s) => onChange(s)} />
      )}
    </div>
  );
}
```

**FilterPanel.tsx (Skizze):**
```tsx
import { useTranslation } from 'react-i18next';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';

interface FilterOptions {
  categories: string[];
  priceRange: { min: number; max: number };
  tags: string[];
}

export function FilterPanel({ filters, onChange, options }: { filters: any; onChange: (f: any) => void; options?: FilterOptions }) {
  const { t } = useTranslation();
  if (!options) return <Skeleton className="h-64" />;

  return (
    <div className="space-y-4">
      <div>
        <Label>Kategorie</Label>
        <Select value={filters.category ?? ''} onValueChange={(v) => onChange({ ...filters, category: v || undefined })}>
          <SelectTrigger>
            <SelectValue placeholder="Alle" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">Alle</SelectItem>
            {options.categories.map((cat) => (
              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label>Preis</Label>
        <Slider
          min={options.priceRange.min}
          max={options.priceRange.max}
          step={0.5}
          value={[filters.minPrice ?? options.priceRange.min, filters.maxPrice ?? options.priceRange.max]}
          onValueChange={([min, max]) => onChange({ ...filters, minPrice: min, maxPrice: max })}
        />
        <p className="text-sm text-gray-600">
          {filters.minPrice?.toFixed(2) ?? options.priceRange.min} € – {filters.maxPrice?.toFixed(2) ?? options.priceRange.max} €
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox id="bio" checked={filters.bioOnly} onCheckedChange={(c) => onChange({ ...filters, bioOnly: c })} />
        <Label htmlFor="bio">Nur Bio</Label>
      </div>

      <div>
        <Label>Sortierung</Label>
        <Select value={filters.sortBy} onValueChange={(v) => onChange({ ...filters, sortBy: v })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="distance">Entfernung</SelectItem>
            <SelectItem value="price">Preis</SelectItem>
            <SelectItem value="name">Name</SelectItem>
            <SelectItem value="newest">Neueste</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
```

**Tests:**
- SearchInput: debounced suggestions
- SearchInput: clears on Escape
- SearchPage: syncs URL params
- SearchPage: applies filters
- FilterPanel: price slider works
- FilterPanel: bio-only checkbox

## Definition of Done

- [ ] SearchPage funktioniert mit allen Filtern
- [ ] Auto-Complete mit Debouncing
- [ ] URL-Sync für Shareable-Searches
- [ ] Sortierung korrekt
- [ ] Tests: ≥ 75% Coverage
- [ ] All Quality-Gates PASSED
