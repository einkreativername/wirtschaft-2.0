/**
 * SearchResults — Liste von Groups + Products als Cards
 *
 * Wird in SearchPage rechts angezeigt.
 * - Group-Card: Name, Subkategorie, Verifiziert-Badge, Link zu /groups/:id
 * - Product-Card: Name, Group, Preis, Link zu /products/:id
 */
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import type { SearchResult as SearchResultData } from '@/lib/search';

interface SearchResultsProps {
  data: SearchResultData | undefined;
  isLoading: boolean;
  hasQuery: boolean;
}

export function SearchResults({ data, isLoading, hasQuery }: SearchResultsProps) {
  if (isLoading) {
    return (
      <div className="space-y-3" data-testid="search-loading">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    );
  }

  if (!data) return null;

  const totalResults = data.totalGroups + data.totalProducts;

  if (totalResults === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center" data-testid="search-empty">
          <span className="material-symbols-outlined text-6xl text-muted-foreground mx-auto mb-3 block">search_off</span>
          <p className="text-muted-foreground">
            {hasQuery
              ? `Keine Ergebnisse für "${data.query ?? ''}"`
              : 'Keine Ergebnisse gefunden.'}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            Versuche es mit einem anderen Suchbegriff oder Filter.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6" data-testid="search-results">
      {data.groups.length > 0 && (
        <section data-testid="search-section-groups">
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <span className="material-symbols-outlined">groups</span>
            Gruppen ({data.totalGroups})
          </h2>
          <div className="space-y-2">
            {data.groups.map((g) => (
              <Link key={g.id} to={`/groups/${g.id}`} data-testid={`search-group-${g.id}`}>
                <Card className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold truncate">{g.name}</h3>
                        {g.isVerified && (
                          <Badge variant="secondary" className="text-xs gap-1">
                            <span className="material-symbols-outlined text-xs">verified</span>
                            Verifiziert
                          </Badge>
                        )}
                      </div>
                      {g.subcategory && (
                        <p className="text-sm text-muted-foreground">{g.subcategory}</p>
                      )}
                      {g.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{g.description}</p>
                      )}
                    </div>
                    {g.distanceKm != null && (
                      <Badge variant="outline" className="text-xs">
                        {g.distanceKm.toFixed(1)} km
                      </Badge>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {data.products.length > 0 && (
        <section data-testid="search-section-products">
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <span className="material-symbols-outlined">inventory_2</span>
            Produkte ({data.totalProducts})
          </h2>
          <div className="space-y-2">
            {data.products.map((p) => (
              <Link key={p.id} to={`/products/${p.id}`} data-testid={`search-product-${p.id}`}>
                <Card className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold truncate">{p.name}</h3>
                      <p className="text-sm text-muted-foreground truncate">
                        {p.groupName} · {p.category}
                      </p>
                      {p.description && (
                        <p className="text-sm text-muted-foreground line-clamp-1 mt-1">{p.description}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg">{(p.priceCents / 100).toFixed(2)} €</p>
                      <p className="text-xs text-muted-foreground">/ {p.unit}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
