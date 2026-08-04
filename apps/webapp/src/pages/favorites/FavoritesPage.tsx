/**
 * FavoritesPage — Liste aller gespeicherten Groups + Products.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFavorites } from '@/lib/favorites';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FavoriteToggle } from '@/components/ui/FavoriteToggle';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

export function FavoritesPage() {
  const [tab, setTab] = useState<'all' | 'group' | 'product'>('all');
  const filter = tab === 'all' ? undefined : tab;
  const { data, isLoading } = useFavorites(filter);

  const groups = data?.groups ?? [];
  const products = data?.products ?? [];
  const total = (data?.totalGroups ?? 0) + (data?.totalProducts ?? 0);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Meine Favoriten</h1>

      <Tabs value={tab} onValueChange={(v) => setTab(v as 'all' | 'group' | 'product')}>
        <TabsList className="mb-6">
          <TabsTrigger value="all" onClick={() => setTab('all')}>
            Alle ({total})
          </TabsTrigger>
          <TabsTrigger value="group" onClick={() => setTab('group')}>
            Gruppen ({data?.totalGroups ?? 0})
          </TabsTrigger>
          <TabsTrigger value="product" onClick={() => setTab('product')}>
            Produkte ({data?.totalProducts ?? 0})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : total === 0 ? (
        <Card>
          <CardContent className="py-12 text-center" data-testid="favorites-empty">
            <span className="material-symbols-outlined text-6xl text-muted-foreground mx-auto mb-3 block">favorite</span>
            <p className="text-muted-foreground">
              Du hast noch keine Favoriten gespeichert.
            </p>
            <Link to="/discover" className="text-primary hover:underline mt-2 inline-block">
              Jetzt entdecken
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3" data-testid="favorites-list">
          {groups.map((g) => (
            <Card key={`g-${g.id}`} data-testid={`favorite-group-${g.targetId}`}>
              <CardContent className="p-4 flex items-center gap-4">
                <Link to={`/groups/${g.targetId}`} className="flex-1 min-w-0">
                  <h3 className="font-semibold truncate">{g.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    Gruppe · Hinzugefügt am {format(new Date(g.createdAt), 'dd.MM.yyyy', { locale: de })}
                  </p>
                </Link>
                <FavoriteToggle targetType="group" targetId={g.targetId} initialFavorited size="sm" />
              </CardContent>
            </Card>
          ))}
          {products.map((p) => (
            <Card key={`p-${p.id}`} data-testid={`favorite-product-${p.targetId}`}>
              <CardContent className="p-4 flex items-center gap-4">
                <Link to={`/products/${p.targetId}`} className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between">
                    <h3 className="font-semibold truncate">{p.name}</h3>
                    <span className="text-primary font-bold ml-2">
                      {((p.priceCents ?? 0) / 100).toFixed(2)} €
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span>{p.groupName}</span>
                    {p.unit && <Badge variant="secondary">/ {p.unit}</Badge>}
                  </div>
                </Link>
                <FavoriteToggle targetType="product" targetId={p.targetId} initialFavorited size="sm" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
