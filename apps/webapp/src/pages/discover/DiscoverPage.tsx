import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../lib/auth-context.js';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent } from '../../components/ui/card.js';
import { Skeleton } from '../../components/ui/skeleton.js';

interface DiscoverGroup {
  id: number;
  name: string;
  type: string;
  subcategory: string | null;
  latitude: number;
  longitude: number;
  distanceKm: number;
  isVerified: boolean;
}

interface DiscoverProduct {
  id: number;
  name: string;
  category: string;
  priceCents: number;
  unit: string;
  distanceKm: number;
}

interface DiscoverResult {
  groups: DiscoverGroup[];
  products: DiscoverProduct[];
  center: { lat: number; lng: number };
  radiusKm: number;
}

export function DiscoverPage() {
  const { api } = useAuth();
  const [params] = useSearchParams();
  const lat = Number(params.get('lat') ?? '53.9');
  const lng = Number(params.get('lng') ?? '13.05');
  const radiusKm = Number(params.get('radiusKm') ?? '50');

  const { data, isLoading, error } = useQuery({
    queryKey: ['discover', { lat, lng, radiusKm }],
    queryFn: () =>
      api.request<DiscoverResult>(`/discover?lat=${lat}&lng=${lng}&radiusKm=${radiusKm}`),
  });

  return (
    <div className="container py-6">
      <div className="mb-4 flex items-baseline justify-between">
        <h1 className="text-2xl font-bold">In deiner Nähe</h1>
        <p className="text-sm text-muted-foreground">
          {data ? `${data.groups.length} Groups, ${data.products.length} Produkte im ${data.radiusKm}km-Umkreis` : 'Lädt...'}
        </p>
      </div>

      {error && (
        <Card className="mb-4 border-destructive">
          <CardContent className="pt-6 text-destructive">
            Karte konnte nicht geladen werden. Bitte später erneut versuchen.
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="pt-6 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </CardContent>
              </Card>
            ))
          : data?.groups.map((g) => (
              <Card key={g.id} className="hover:shadow-md transition-shadow">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold">{g.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {g.subcategory ?? g.type} · {g.distanceKm.toFixed(1)} km
                      </p>
                    </div>
                    {g.isVerified && (
                      <span className="material-symbols-outlined text-primary" title="Verifiziert">verified</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
      </div>
    </div>
  );
}
