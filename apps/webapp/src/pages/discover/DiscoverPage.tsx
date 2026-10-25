import { useState, useMemo, lazy, Suspense, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../../lib/auth-context.js';
import { useUserLocation } from '../../lib/useUserLocation.js';
import { Card, CardContent } from '../../components/ui/card.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { Badge } from '../../components/ui/badge.js';
import { cn } from '../../lib/cn.js';

// Lazy-load map (saves 290KB+ on Landing/SignIn/etc)
const MapView = lazy(() =>
  import('../../components/map/MapView.js').then((m) => ({ default: m.MapView })),
);
const PinLayer = lazy(() =>
  import('../../components/map/PinLayer.js').then((m) => ({ default: m.PinLayer })),
);
const UserLocationMarker = lazy(() =>
  import('../../components/map/UserLocationMarker.js').then((m) => ({ default: m.UserLocationMarker })),
);
import type { MapPin } from '../../components/map/PinLayer.js';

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

const SUB_CATEGORIES = ['', 'LANDWIRTSCHAFT', 'HANDWERK', 'HAUSVERWALTUNG', 'DIENSTLEISTUNG', 'GASTRO', 'GESUNDHEIT', 'BILDUNG', 'SONSTIGE'];

export function DiscoverPage() {
  const { api } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [bottomSheetOpen, setBottomSheetOpen] = useState(false);
  const { position: geoPosition, konstantz, konstantzRadiusKm } = useUserLocation();

  // First non-null geo position wins — map to URL params
  const effectivePos = geoPosition ?? konstantz;

  // Sync geolocation into URL params (only if not already set by user)
  useEffect(() => {
    if (geoPosition && !params.has('lat')) {
      const next = new URLSearchParams(params);
      next.set('lat', String(geoPosition.lat));
      next.set('lng', String(geoPosition.lng));
      next.set('radiusKm', '25');
      setParams(next, { replace: true });
    }
  }, [geoPosition, params, setParams]);

  const urlLat = params.get('lat');
  const urlLng = params.get('lng');
  const lat = urlLat ? Number(urlLat) : effectivePos.lat;
  const lng = urlLng ? Number(urlLng) : effectivePos.lng;
  const radiusKm = Number(params.get('radiusKm') ?? (geoPosition ? '25' : String(konstantzRadiusKm)));
  const subcategory = params.get('subcategory') ?? '';
  const types = params.get('types') ?? 'groups,products';

  const { data, isLoading, error } = useQuery({
    queryKey: ['discover', { lat, lng, radiusKm, subcategory, types }],
    queryFn: () => {
      const url = new URLSearchParams({
        lat: String(lat),
        lng: String(lng),
        radiusKm: String(radiusKm),
        types,
        ...(subcategory ? { subcategory } : {}),
      });
      return api.request<DiscoverResult>(`/discover?${url.toString()}`);
    },
  });

  const pins: MapPin[] = useMemo(
    () =>
      (data?.groups ?? []).map((g) => ({
        id: g.id,
        lat: g.latitude,
        lng: g.longitude,
        label: g.name,
        onClick: () => setSelectedGroupId(g.id),
      })),
    [data?.groups],
  );

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      {/* Filter toolbar */}
      <motion.div
        initial={{ y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="border-b bg-background/95 backdrop-blur p-3 flex flex-wrap items-center gap-2 z-10"
      >
        <span className="text-sm font-medium">Filter:</span>
        <select
          aria-label="Kategorie filtern"
          value={subcategory}
          onChange={(e) => setParam('subcategory', e.target.value)}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
        >
          {SUB_CATEGORIES.map((s) => (
            <option key={s} value={s}>
              {s || 'Alle Kategorien'}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Radius:</span>
          <Input
            aria-label="Radius in Kilometern"
            type="number"
            min={10}
            max={200}
            value={radiusKm}
            onChange={(e) => setParam('radiusKm', e.target.value)}
            className="w-20 h-9"
          />
          <span className="text-sm text-muted-foreground">km</span>
        </div>
        <div className="ml-auto text-sm text-muted-foreground">
          {data ? `${data.groups.length} Groups · ${data.products.length} Produkte` : 'Lädt...'}
        </div>
      </motion.div>

      {/* Map + Sidebar */}
      <div className="flex-1 flex relative">
        {/* Map (Desktop + Mobile base) */}
        <div className="flex-1 relative">
          <Suspense fallback={<div className="flex items-center justify-center h-full bg-muted"><Skeleton className="h-32 w-32 rounded-full" /></div>}>
            <MapView center={{ lat, lng }} zoom={9}>
              {(map) => (
                <>
                  <PinLayer map={map} pins={pins} />
                  <UserLocationMarker map={map} lat={lat} lng={lng} />
                </>
              )}
            </MapView>
          </Suspense>
        </div>

        {/* Sidebar (Desktop ≥1024px) */}
        <aside className="hidden lg:flex w-96 flex-col border-l bg-background overflow-y-auto">
          <DiscoverList
            groups={data?.groups ?? []}
            products={data?.products ?? []}
            isLoading={isLoading}
            error={!!error}
            selectedGroupId={selectedGroupId}
            onSelectGroup={setSelectedGroupId}
            onNavigate={navigate}
          />
        </aside>

        {/* Bottom-Sheet (Mobile) */}
        <div className="lg:hidden absolute bottom-0 inset-x-0 z-20">
          <motion.div
            initial={false}
            animate={{ height: bottomSheetOpen ? '60vh' : '15vh' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="bg-background rounded-t-2xl border-t shadow-2xl overflow-hidden"
            data-testid="bottom-sheet"
          >
            <button
              onClick={() => setBottomSheetOpen((v) => !v)}
              className="w-full h-6 flex items-center justify-center"
              aria-label={bottomSheetOpen ? 'Bottom-Sheet schließen' : 'Bottom-Sheet öffnen'}
            >
              <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
            </button>
            <div className="overflow-y-auto h-[calc(100%-1.5rem)]">
              <DiscoverList
                groups={data?.groups ?? []}
                products={data?.products ?? []}
                isLoading={isLoading}
                error={!!error}
                selectedGroupId={selectedGroupId}
                onSelectGroup={setSelectedGroupId}
                onNavigate={navigate}
              />
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function DiscoverList({
  groups,
  products,
  isLoading,
  error,
  selectedGroupId,
  onSelectGroup,
  onNavigate,
}: {
  groups: DiscoverGroup[];
  products: DiscoverProduct[];
  isLoading: boolean;
  error: boolean;
  selectedGroupId: number | null;
  onSelectGroup: (id: number) => void;
  onNavigate: (path: string) => void;
}) {
  if (error) {
    return (
      <Card className="m-4 border-destructive">
        <CardContent className="pt-6 text-destructive">Karte konnte nicht geladen werden.</CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.05 } } }} className="p-4 space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <motion.div
            key={i}
            variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
          >
            <Card>
              <CardContent className="pt-4 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>
    );
  }

  if (groups.length === 0 && products.length === 0) {
    return (
      <Card className="m-4">
        <CardContent className="pt-6 text-muted-foreground text-center">
          Keine Ergebnisse im Umkreis. Versuche einen größeren Radius.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="p-4 space-y-3" data-testid="discover-list">
      <AnimatePresence>
        {groups.map((g, i) => (
          <motion.div
            key={g.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            whileHover={{ y: -2 }}
            layout
          >
            <Card
              className={cn(
                'transition-shadow hover:shadow-md',
                selectedGroupId === g.id && 'border-primary',
              )}
            >
              <CardContent className="pt-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold truncate">{g.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {g.subcategory ?? g.type} · {g.distanceKm.toFixed(1)} km
                    </p>
                  </div>
                  {g.isVerified && <span className="material-symbols-outlined text-primary">verified</span>}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`${g.name} auf Karte anzeigen`}
                    aria-pressed={selectedGroupId === g.id}
                    onClick={() => onSelectGroup(g.id)}
                  >
                    Auf Karte
                  </Button>
                  <Button
                    variant="link"
                    size="sm"
                    className="p-0 h-auto"
                    onClick={() => onNavigate(`/groups/${g.id}`)}
                  >
                    Details →
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </AnimatePresence>

      {products.length > 0 && (
        <>
          <h4 className="text-sm font-medium text-muted-foreground mt-6">Produkte</h4>
          {products.map((p) => (
            <motion.div key={p.id} whileHover={{ y: -2 }} layout>
              <Link to={`/products/${p.id}`} className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Card className="cursor-pointer hover:shadow-md">
                  <CardContent className="pt-4">
                    <div className="flex items-baseline justify-between">
                      <h4 className="font-medium truncate">{p.name}</h4>
                      <span className="text-primary font-semibold">{(p.priceCents / 100).toFixed(2)} €</span>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      <Badge variant="secondary">{p.category}</Badge> · {p.unit} · {p.distanceKm.toFixed(1)} km
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </>
      )}
    </div>
  );
}
