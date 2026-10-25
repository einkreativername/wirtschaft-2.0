import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

/**
 * FavoritesSkeleton (W13-2) — Layout-treues Skeleton für FavoritesPage.
 *
 * Grid mit 6 Produkt-Karten (Bild + Name + Preis).
 */
export function FavoritesSkeleton() {
  return (
    <div
      className="container mx-auto px-4 py-8 space-y-4"
      data-testid="favorites-skeleton"
      role="status"
      aria-label="Lade Favoriten…"
    >
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }, (_, i) => (
          <Card key={i}>
            <CardContent className="p-0">
              <Skeleton className="h-40 w-full rounded-t-lg" />
              <div className="p-4 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/3" />
                <div className="flex items-center justify-between pt-2">
                  <Skeleton className="h-5 w-16" />
                  <Skeleton className="h-8 w-24" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
