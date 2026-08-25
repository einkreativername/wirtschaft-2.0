import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { SkeletonText } from '@/components/ui/SkeletonText';

/**
 * OrderDetailSkeleton (W13-2) — Layout-treues Skeleton für OrderDetailPage.
 *
 * Spiegelt das finale Layout: Header + Status + Item-List + Total + Sidebar.
 */
export function OrderDetailSkeleton() {
  return (
    <div
      className="container mx-auto px-4 py-8 space-y-6"
      data-testid="order-detail-skeleton"
      role="status"
      aria-label="Lade Bestellung…"
    >
      {/* Header */}
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-40" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main: items + status */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardContent className="pt-6 space-y-4">
              <Skeleton className="h-6 w-32" />
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-12 w-12 rounded" />
                  <div className="flex-1 space-y-1">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                  <Skeleton className="h-4 w-16" />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <SkeletonText lines={3} />
            </CardContent>
          </Card>
        </div>

        {/* Sidebar: total + actions */}
        <div className="space-y-4">
          <Card>
            <CardContent className="pt-6 space-y-3">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
