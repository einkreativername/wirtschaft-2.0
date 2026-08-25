import { EmptyState } from '@/components/ui/EmptyState';

/**
 * FavoritesEmpty (W13-3) — Wird gezeigt, wenn keine Favoriten existieren.
 */
export function FavoritesEmpty() {
  return (
    <EmptyState
      icon="favorite_border"
      title="Noch keine Favoriten"
      description="Speichere Produkte und Groups, die dir gefallen — du findest sie hier wieder."
      action={{ to: '/discover', label: 'Jetzt entdecken' }}
      testId="favorites-empty"
    />
  );
}
