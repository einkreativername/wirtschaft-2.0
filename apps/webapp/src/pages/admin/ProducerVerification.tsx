import { Link } from 'react-router-dom';
import { ProducerVerificationCard } from '../../components/admin/ProducerVerificationCard.js';
import { Button } from '../../components/ui/button.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { usePendingVerifications, useReviewVerification } from '../../lib/admin.js';

export function ProducerVerification() {
  const { data, isLoading } = usePendingVerifications(50);
  const review = useReviewVerification();

  return (
    <div className="container mx-auto px-4 py-8" data-testid="producer-verification">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <Link to="/admin" className="hover:text-foreground">
              Admin
            </Link>
            <span>/</span>
            <span>Verifizierungen</span>
          </div>
          <h1 className="text-3xl font-bold">Producer-Verification</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {data?.total ?? 0} offene BUSINESS-Groups
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link to="/admin/products">Produkt-Moderation</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/admin">← Dashboard</Link>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-2 gap-4">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      ) : data?.items && data.items.length > 0 ? (
        <div className="grid md:grid-cols-2 gap-4">
          {data.items.map((item) => (
            <ProducerVerificationCard
              key={item.id}
              item={item}
              busy={review.isPending}
              onReview={(input) => review.mutate(input)}
            />
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground text-center py-12" data-testid="verifications-empty">
          Keine offenen Verifizierungen.
        </p>
      )}
    </div>
  );
}
