import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../lib/auth-context.js';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { Badge } from '../../components/ui/badge.js';
import { Button } from '../../components/ui/button.js';
import { ReviewsSection } from '../../components/reviews/ReviewsSection.js';
import { useProductRating } from '../../lib/reviews.js';
import { StarRating } from '../../components/reviews/StarRating.js';
import { ShareButtons } from '../../components/ui/ShareButtons.js';
import { useAddToCart } from '../../lib/cart.js';

type ProductData = {
  product: {
    id: number;
    name: string;
    description: string | null;
    priceCents: number;
    unit: string;
    category: string;
    isOrganic: boolean;
    stockQuantity: number;
  };
};

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const { api } = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ['product', id],
    queryFn: () => api.request<ProductData>(`/products/${id}`),
    enabled: !!id,
  });

  // Hooks must be called unconditionally and before any early return (rules-of-hooks).
  // useProductRating is keyed by id so it's safe to call even when the product query is loading.
  const productId = data?.product.id;
  const { data: ratingData } = useProductRating(productId ?? null);
  const rating = ratingData?.rating;
  const addToCart = useAddToCart();

  if (isLoading) {
    return (
      <div className="container py-12 space-y-4">
        <Skeleton className="h-12 w-1/2" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container py-12">
        <Card className="border-destructive">
          <CardContent className="pt-6 text-destructive">Produkt nicht gefunden.</CardContent>
        </Card>
      </div>
    );
  }

  const p = data.product;
  const euros = (p.priceCents / 100).toFixed(2);

  return (
    <div className="container py-12 max-w-3xl">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 flex-wrap">
            <CardTitle>{p.name}</CardTitle>
            <Badge variant="secondary">{p.category}</Badge>
            {p.isOrganic && <Badge>Bio</Badge>}
          </div>
          {rating && rating.reviewCount > 0 && (
            <div className="flex items-center gap-2 mt-2" data-testid="product-header-rating">
              <StarRating value={Math.round(rating.avgRating)} readOnly size="sm" />
              <span className="text-sm text-muted-foreground">
                {rating.avgRating.toFixed(1)} · {rating.reviewCount} Bewertungen
              </span>
            </div>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {p.description && <p className="text-muted-foreground">{p.description}</p>}
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-primary">{euros} €</span>
            <span className="text-muted-foreground">/ {p.unit}</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {p.stockQuantity === -1 ? 'Auf Lager' : `${p.stockQuantity} verfügbar`}
          </p>
          <Button
            className="w-full sm:w-auto"
            disabled={addToCart.isPending || p.stockQuantity === 0}
            onClick={() => addToCart.mutate({ productId: p.id, quantity: 1 })}
          >
            In den Warenkorb
          </Button>
          <ShareButtons
            url={typeof window !== 'undefined' ? `${window.location.origin}/products/${p.id}` : `/products/${p.id}`}
            title={p.name}
            text={`Schau dir ${p.name} (${euros} €/${p.unit}) auf wirtschaft an`}
            className="pt-4 border-t"
            size="sm"
          />
        </CardContent>
      </Card>

      <ReviewsSection productId={p.id} />
    </div>
  );
}
