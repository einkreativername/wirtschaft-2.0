/**
 * FilterPanel — Sidebar mit Type/Subcategory/Verified/Sort-Optionen
 *
 * Wird in SearchPage links angezeigt (oder als Drawer auf Mobile)
 */
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import type { SearchType, SearchSortBy } from '@/lib/search';

const SUBCATEGORIES: Array<{ value: string; label: string }> = [
  { value: 'LANDWIRTSCHAFT', label: 'Landwirtschaft' },
  { value: 'HANDWERK', label: 'Handwerk' },
  { value: 'HAUSVERWALTUNG', label: 'Hausverwaltung' },
  { value: 'DIENSTLEISTUNG', label: 'Dienstleistung' },
  { value: 'GASTRO', label: 'Gastro' },
  { value: 'GESUNDHEIT', label: 'Gesundheit' },
  { value: 'BILDUNG', label: 'Bildung' },
  { value: 'SONSTIGE', label: 'Sonstige' },
];

const SORTS: Array<{ value: SearchSortBy; label: string }> = [
  { value: 'relevance', label: 'Relevanz' },
  { value: 'distance', label: 'Entfernung' },
  { value: 'name', label: 'Name (A-Z)' },
  { value: 'newest', label: 'Neueste' },
];

export interface FilterValue {
  type: SearchType;
  subcategory: string | undefined;
  verified: boolean;
  sortBy: SearchSortBy;
}

interface FilterPanelProps {
  value: FilterValue;
  onChange: (next: FilterValue) => void;
}

export function FilterPanel({ value, onChange }: FilterPanelProps) {
  return (
    <Card data-testid="filter-panel">
      <CardContent className="p-4 space-y-4">
        <div>
          <Label className="text-sm font-semibold mb-2 block">Typ</Label>
          <div className="flex flex-col gap-1" data-testid="filter-type">
            {(['all', 'groups', 'products'] as SearchType[]).map((t) => (
              <label key={t} className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="type"
                  value={t}
                  checked={value.type === t}
                  onChange={() => onChange({ ...value, type: t })}
                  data-testid={`filter-type-${t}`}
                />
                <span>{t === 'all' ? 'Alle' : t === 'groups' ? 'Gruppen' : 'Produkte'}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <Label className="text-sm font-semibold mb-2 block">Subkategorie</Label>
          <select
            data-testid="filter-subcategory"
            className="w-full h-9 rounded-md border border-input bg-background text-sm px-2"
            value={value.subcategory ?? ''}
            onChange={(e) => onChange({ ...value, subcategory: e.target.value || undefined })}
          >
            <option value="">Alle</option>
            {SUBCATEGORIES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              data-testid="filter-verified"
              checked={value.verified}
              onChange={(e) => onChange({ ...value, verified: e.target.checked })}
            />
            <span>Nur verifizierte</span>
          </label>
        </div>

        <div>
          <Label className="text-sm font-semibold mb-2 block">Sortierung</Label>
          <div className="flex flex-col gap-1" data-testid="filter-sort">
            {SORTS.map((s) => (
              <label key={s.value} className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="sortBy"
                  value={s.value}
                  checked={value.sortBy === s.value}
                  onChange={() => onChange({ ...value, sortBy: s.value })}
                  data-testid={`filter-sort-${s.value}`}
                />
                <span>{s.label}</span>
              </label>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
