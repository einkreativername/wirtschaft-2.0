import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

/**
 * MessagesSkeleton (W13-2) — Layout-treues Skeleton für MessagesPage.
 *
 * Spiegelt das finale Layout: Thread-Liste (links) + aktiver Thread (rechts).
 */
export function MessagesSkeleton() {
  return (
    <div
      className="container mx-auto px-4 py-6"
      data-testid="messages-skeleton"
      role="status"
      aria-label="Lade Nachrichten…"
    >
      <Skeleton className="h-8 w-48 mb-4" />
      <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-4 h-[calc(100vh-12rem)]">
        {/* Thread list */}
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y">
              {Array.from({ length: 5 }, (_, i) => (
                <li key={i} className="p-3 flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-1">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                  <Skeleton className="h-3 w-8" />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* Active thread */}
        <Card>
          <CardContent className="pt-6 space-y-4">
            <Skeleton className="h-6 w-1/2" />
            <div className="space-y-3">
              {Array.from({ length: 3 }, (_, i) => (
                <div
                  key={i}
                  className={`flex ${i % 2 === 0 ? 'justify-start' : 'justify-end'}`}
                >
                  <Skeleton className={`h-12 w-2/3 ${i % 2 === 0 ? 'rounded-r-lg' : 'rounded-l-lg'}`} />
                </div>
              ))}
            </div>
            <div className="flex gap-2 pt-4">
              <Skeleton className="h-10 flex-1" />
              <Skeleton className="h-10 w-20" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
