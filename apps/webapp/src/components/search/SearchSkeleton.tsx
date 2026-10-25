import { Skeleton } from '@/components/ui/skeleton';

/**
 * SearchSkeleton (W13-2) — Layout-treues Skeleton für SearchPage.
 *
 * Sidebar (Filter) + Result-Liste.
 */
export function SearchSkeleton() {
  return (
    <div
      className="container mx-auto px-4 py-6 grid grid-cols-1 md:grid-cols-[260px_1fr] gap-6"
      data-testid="search-skeleton"
      role="status"
      aria-label="Lade Suchergebnisse…"
    >
      {/* Filter sidebar */}
      <div className="space-y-4">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>

      {/* Result list */}
      <div className="space-y-3">
        <Skeleton className="h-5 w-40" />
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 p-3 border rounded-lg">
            <Skeleton className="h-16 w-16 rounded" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <Skeleton className="h-6 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}
