/**
 * ReviewsSection — Reviews-Liste mit Rating-Aggregat + Write-Modal.
 *
 * Verwendung in ProductDetail:
 *   <ReviewsSection productId={product.id} />
 *
 * Welle 11 #11-8: Helpful-Votes (Toggle-Button + Sort-Option `helpful`).
 */
import { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import {
  useProductReviews,
  useProductRating,
  useCreateReview,
  useToggleHelpful,
  type ReviewWithUser,
} from '@/lib/reviews';
import { ApiError } from '@/lib/api';
import { StarRating } from './StarRating';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

interface ReviewsSectionProps {
  productId: number;
}

export function ReviewsSection({ productId }: ReviewsSectionProps) {
  const { isAuthenticated, user } = useAuth();
  const { data: ratingData } = useProductRating(productId);
  const [sort, setSort] = useState<'newest' | 'helpful'>('newest');
  const { data: reviewsData, isLoading } = useProductReviews(productId, 1, 10, sort);
  const [writeOpen, setWriteOpen] = useState(false);
  const toggleHelpful = useToggleHelpful();

  const rating = ratingData?.rating;
  const reviews = reviewsData?.items ?? [];
  const total = reviewsData?.total ?? 0;

  return (
    <section className="mt-8" data-testid="reviews-section">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold">Bewertungen</h2>
        {isAuthenticated && (
          <Button
            variant="outline"
            onClick={() => setWriteOpen((v) => !v)}
            data-testid="write-review-toggle"
          >
            <span className="material-symbols-outlined mr-2">edit</span>
            Bewertung schreiben
          </Button>
        )}
      </div>

      {/* Aggregate */}
      {rating && rating.reviewCount > 0 && (
        <Card className="mb-4" data-testid="rating-aggregate">
          <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex flex-col items-center">
              <div className="text-5xl font-bold" data-testid="avg-rating">
                {rating.avgRating.toFixed(1)}
              </div>
              <StarRating value={Math.round(rating.avgRating)} readOnly size="sm" />
              <div className="text-xs text-muted-foreground mt-1">
                {rating.reviewCount} Bewertung{rating.reviewCount !== 1 ? 'en' : ''}
              </div>
            </div>
            <div className="flex-1 space-y-1">
              {[
                { stars: 5, count: rating.count5 },
                { stars: 4, count: rating.count4 },
                { stars: 3, count: rating.count3 },
                { stars: 2, count: rating.count2 },
                { stars: 1, count: rating.count1 },
              ].map((row) => (
                <div key={row.stars} className="flex items-center gap-2 text-xs">
                  <span className="w-4 text-right">{row.stars}</span>
                  <span className="material-symbols-outlined text-yellow-500 text-sm">star</span>
                  <div className="flex-1 h-2 bg-muted rounded overflow-hidden">
                    <div
                      className="h-full bg-yellow-500"
                      style={{ width: `${rating.reviewCount > 0 ? (row.count / rating.reviewCount) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="w-6 text-muted-foreground">{row.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Write Review Form */}
      {writeOpen && (
        <WriteReviewForm productId={productId} onClose={() => setWriteOpen(false)} />
      )}

      {/* Reviews List */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground" data-testid="reviews-empty">
            Noch keine Bewertungen. Sei der Erste!
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Welle 11 #11-8: Sort-Option (Newest / Hilfreich) */}
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-muted-foreground">
              {total} {total === 1 ? 'Bewertung' : 'Bewertungen'}
            </p>
            <div
              className="flex items-center gap-2"
              role="group"
              aria-label="Sortierung"
            >
              <span className="text-xs text-muted-foreground">Sortieren nach:</span>
              <Button
                variant={sort === 'newest' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSort('newest')}
                aria-pressed={sort === 'newest'}
                data-testid="reviews-sort-newest"
              >
                Neueste
              </Button>
              <Button
                variant={sort === 'helpful' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSort('helpful')}
                aria-pressed={sort === 'helpful'}
                data-testid="reviews-sort-helpful"
              >
                Hilfreichste
              </Button>
            </div>
          </div>
          <ul className="space-y-3" data-testid="reviews-list">
            {reviews.map((r) => (
              <ReviewCard
                key={r.id}
                review={r}
                isOwnReview={user?.id === r.userId}
                isAuthenticated={isAuthenticated}
                onToggleHelpful={() => toggleHelpful.mutate(r.id)}
                isPending={toggleHelpful.isPending}
              />
            ))}
          </ul>
        </>
      )}

      {total > 10 && (
        <p className="text-xs text-muted-foreground mt-2 text-center">
          Zeige 10 von {total} Bewertungen
        </p>
      )}
    </section>
  );
}

function ReviewCard({
  review,
  isOwnReview,
  isAuthenticated,
  onToggleHelpful,
  isPending,
}: {
  review: ReviewWithUser;
  isOwnReview: boolean;
  isAuthenticated: boolean;
  onToggleHelpful: () => void;
  isPending: boolean;
}) {
  const name = [review.userFirstName, review.userLastName].filter(Boolean).join(' ') || 'Anonym';
  const count = review.helpfulCount ?? 0;
  return (
    <li data-testid={`review-${review.id}`}>
      <Card>
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <StarRating value={review.rating} readOnly size="sm" />
              {review.title && <h3 className="font-semibold mt-1">{review.title}</h3>}
            </div>
            <span className="text-xs text-muted-foreground">
              {format(new Date(review.createdAt), 'dd.MM.yyyy', { locale: de })}
            </span>
          </div>
          {review.body && <p className="text-sm text-muted-foreground mt-2">{review.body}</p>}
          <p className="text-xs text-muted-foreground mt-2">— {name}</p>
          {/* Welle 11 #11-8: Helpful-Toggle */}
          <div className="flex items-center gap-2 mt-3 pt-3 border-t">
            <Button
              variant={review.votedHelpful ? 'default' : 'outline'}
              size="sm"
              onClick={onToggleHelpful}
              disabled={!isAuthenticated || isOwnReview || isPending}
              data-testid={`review-helpful-${review.id}`}
              aria-label={review.votedHelpful ? 'Hilfreich-Markierung entfernen' : 'Als hilfreich markieren'}
              aria-pressed={review.votedHelpful ?? false}
            >
              <span className="material-symbols-outlined text-base mr-1" aria-hidden="true">
                {review.votedHelpful ? 'thumb_up' : 'thumb_up_off'}
              </span>
              Hilfreich
            </Button>
            <span
              className="text-sm text-muted-foreground"
              data-testid={`review-helpful-count-${review.id}`}
            >
              {count === 0
                ? 'Noch niemand fand das hilfreich'
                : `${count} fanden das hilfreich`}
            </span>
            {isOwnReview && (
              <span className="text-xs text-muted-foreground italic ml-auto">
                Eigene Review
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </li>
  );
}

function WriteReviewForm({ productId, onClose }: { productId: number; onClose: () => void }) {
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [orderId, setOrderId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const create = useCreateReview();

  // Find recent completed orders of the user
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (rating === 0) {
      setError('Bitte Sterne vergeben');
      return;
    }
    if (!orderId) {
      setError('Bestellung-ID fehlt');
      return;
    }
    try {
      await create.mutateAsync({
        productId,
        orderId: Number(orderId),
        rating,
        title: title || undefined,
        body: body || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Fehler beim Speichern');
    }
  };

  return (
    <Card className="mb-4" data-testid="write-review-form">
      <CardContent className="p-4 space-y-3">
        <h3 className="font-semibold">Deine Bewertung</h3>

        <div>
          <label className="text-sm text-muted-foreground">Bestellung</label>
          <input
            type="number"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="Bestellung-ID"
            className="w-full h-9 px-3 mt-1 rounded-md border border-input bg-background text-sm"
            data-testid="review-order-id"
          />
        </div>

        <div>
          <label className="text-sm text-muted-foreground">Sterne</label>
          <div className="mt-1">
            <StarRating value={rating} onChange={setRating} size="md" />
          </div>
        </div>

        <div>
          <label className="text-sm text-muted-foreground">Titel (optional)</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            className="w-full h-9 px-3 mt-1 rounded-md border border-input bg-background text-sm"
            data-testid="review-title"
          />
        </div>

        <div>
          <label className="text-sm text-muted-foreground">Text (optional)</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={2000}
            rows={3}
            className="w-full px-3 py-2 mt-1 rounded-md border border-input bg-background text-sm"
            data-testid="review-body"
          />
        </div>

        {error && <p className="text-sm text-destructive" data-testid="review-error">{error}</p>}

        <div className="flex gap-2">
          <Button onClick={handleSubmit} disabled={create.isPending} data-testid="review-submit">
            {create.isPending ? 'Speichere…' : 'Speichern'}
          </Button>
          <Button variant="ghost" onClick={onClose} type="button">
            Abbrechen
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
