import { EmptyState } from '@/components/ui/EmptyState';

export interface SearchEmptyProps {
  query?: string;
  onResetFilters?: () => void;
}

/**
 * SearchEmpty (W13-3) — Wird gezeigt, wenn die Suche keine Treffer hat.
 */
export function SearchEmpty({ query, onResetFilters }: SearchEmptyProps) {
  return (
    <EmptyState
      icon="search_off"
      title={query ? `Keine Ergebnisse für „${query}“` : 'Keine Ergebnisse gefunden'}
      description="Versuche es mit einem anderen Suchbegriff oder passe die Filter an."
      action={onResetFilters ? { label: 'Filter zurücksetzen', onClick: onResetFilters } : undefined}
      testId="search-empty"
    />
  );
}
