/**
 * FavoriteToggle — Herz-Button zum Speichern/Lösen von Favoriten.
 *
 * Verwendung:
 *   <FavoriteToggle targetType="group" targetId={g.id} />
 *   <FavoriteToggle targetType="product" targetId={p.id} size="sm" />
 */
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useToggleFavorite } from '@/lib/favorites';
import { cn } from '@/lib/cn';

interface FavoriteToggleProps {
  targetType: 'group' | 'product';
  targetId: number;
  initialFavorited?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'h-7 w-7 text-lg',
  md: 'h-9 w-9 text-2xl',
};

export function FavoriteToggle({
  targetType,
  targetId,
  initialFavorited = false,
  size = 'md',
  className = '',
}: FavoriteToggleProps) {
  const { isAuthenticated } = useAuth();
  const [favorited, setFavorited] = useState(initialFavorited);
  const toggle = useToggleFavorite();

  // Sync with prop changes
  useEffect(() => { setFavorited(initialFavorited); }, [initialFavorited]);

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      // Could trigger a "please sign in" toast here
      return;
    }
    // Optimistic update
    setFavorited((v) => !v);
    toggle.mutate(
      { targetType, targetId },
      {
        onError: () => {
          // Revert on error
          setFavorited((v) => !v);
        },
      },
    );
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={toggle.isPending}
      className={cn(
        'inline-flex items-center justify-center rounded-full transition-all hover:scale-110',
        'hover:bg-red-50 disabled:opacity-50',
        SIZE_CLASSES[size],
        className,
      )}
      aria-label={favorited ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'}
      aria-pressed={favorited}
      data-testid={`favorite-toggle-${targetType}-${targetId}`}
    >
      <span
        className={cn(
          'material-symbols-outlined transition-colors',
          favorited ? 'text-red-500' : 'text-gray-400',
        )}
        style={{ fontVariationSettings: favorited ? "'FILL' 1" : "'FILL' 0" }}
      >
        favorite
      </span>
    </button>
  );
}
