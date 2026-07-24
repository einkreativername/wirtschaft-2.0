import { useParams, Link } from 'react-router-dom';
import { useGroupProducts } from '@/lib/groups';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

export function GroupProducts() {
  const { groupId } = useParams<{ groupId: string }>();
  const { data, isLoading } = useGroupProducts(groupId!);

  if (isLoading) {
    return <div className="container py-8"><Skeleton className="h-96" /></div>;
  }

  const products = data?.products ?? [];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Produkte</h1>
        <Button asChild data-testid="new-product-button">
          <Link to={`/groups/${groupId}/products/new`}>
            <span className="material-symbols-outlined text-base mr-1">add</span>
            Neues Produkt
          </Link>
        </Button>
      </div>

      {products.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <p>Noch keine Produkte.</p>
            <Button asChild variant="link" className="mt-2">
              <Link to={`/groups/${groupId}/products/new`}>Erstes Produkt erstellen</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2" data-testid="products-list">
          {products.map((p) => (
            <Card key={p.id} data-testid={`product-row-${p.id}`}>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold truncate">{p.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {p.category} · {p.stockQuantity} {p.unit} verfügbar
                  </p>
                </div>
                <p className="font-semibold w-24 text-right">{(p.priceCents / 100).toFixed(2)} €</p>
                <Badge variant={p.isActive ? 'default' : 'secondary'}>
                  {p.isActive ? 'Verfügbar' : 'Inaktiv'}
                </Badge>
                <Button asChild variant="ghost" size="sm">
                  <Link to={`/groups/${groupId}/products/${p.id}`}>
                    <span className="material-symbols-outlined text-base">edit</span>
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
