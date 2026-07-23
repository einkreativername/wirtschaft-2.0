# Welle 5 Plan 02: Map-Discovery-Page (MapLibre + 50km)

> **Status:** Draft | **Repo:** wirtschaft-webapp | **Aufwand:** 2 Tage
> **Spec:** `docs/superpowers/specs/welle-5/README.md`

## Goal

Interaktive Karte zeigt alle Standorte in 50km-Umkreis, mit Markern, Clustering, und Filter.

## Architecture

```
src/components/map/
├── MapContainer.tsx       # MapLibre-Wrapper (dynamic-import ssr:false)
├── MapControls.tsx        # Zoom, Filter, Radius-Slider
├── MarkerCluster.tsx      # Pin-Cluster
├── UserLocationMarker.tsx
├── DiscoveryStateMachine # wie 1.0, portiert
└── __tests__/

src/hooks/
├── useDiscoveryStateMachine.ts
├── useMapData.ts
└── useMapMarkers.ts
```

## Task 1: MapLibre-Integration

**Files:**
- Create: `src/components/map/MapContainer.tsx`
- Create: `src/components/map/MapControls.tsx`
- Create: `src/components/map/__tests__/MapContainer.test.tsx`
- Create: `src/hooks/useMapData.ts`

**MapContainer.tsx (Skizze — dynamic-import für SSR-safety):**
```tsx
import { useEffect, useRef, useState } from 'react';
import maplibregl, { Map, type LngLatLike } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useMapData } from '@/hooks/useMapData';
import { useGeo } from '@/hooks/useGeo';
import { useDiscoveryStateMachine } from '@/hooks/useDiscoveryStateMachine';
import { UserLocationMarker } from './UserLocationMarker';
import { ProducerMarker } from './ProducerMarker';
import { ClusterLayer } from './ClusterLayer';

const TILES_URL = import.meta.env.VITE_MAP_TILES_URL || 'https://tiles.openfreemap.org/styles/liberty';
const DEFAULT_CENTER: LngLatLike = [9.4753, 47.6597]; // Landkreis Konstanz
const DEFAULT_ZOOM = 10;

interface MapContainerProps {
  radiusKm?: number;
  category?: string;
  onProducerClick?: (producerId: string) => void;
}

export function MapContainer({ radiusKm = 50, category, onProducerClick }: MapContainerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<Map | null>(null);
  const [ready, setReady] = useState(false);
  const { userLocation, requestLocation } = useGeo();
  const { data, isLoading, isError } = useMapData({ lat: userLocation?.latitude, lng: userLocation?.longitude, radiusKm, category });
  const { phase } = useDiscoveryStateMachine({ hasUserLocation: !!userLocation, hasData: !!data });

  useEffect(() => {
    if (!mapRef.current) return;
    const map = new maplibregl.Map({
      container: mapRef.current,
      style: TILES_URL,
      center: userLocation ? [userLocation.longitude, userLocation.latitude] : DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
    });
    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true } }), 'top-right');
    map.on('load', () => setReady(true));
    mapInstance.current = map;
    return () => map.remove();
  }, []);

  useEffect(() => {
    if (!ready || !data) return;
    // Add or update source + layers
    // ... source: 'producers', cluster: true, ...
  }, [ready, data]);

  return (
    <div className="relative h-full w-full">
      <div ref={mapRef} className="absolute inset-0" />
      {phase === 'locating' && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-white px-4 py-2 rounded shadow">
          Standort wird ermittelt…
        </div>
      )}
      {phase === 'error' && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-50 text-red-700 px-4 py-2 rounded">
          Karte konnte nicht geladen werden
        </div>
      )}
    </div>
  );
}
```

**useMapData.ts:**
```typescript
import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export interface MapDataResponse {
  locations: Array<{
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    offers: Array<{ id: string; productName: string; price: number }>;
    distance: number;
  }>;
}

export function useMapData(opts: { lat?: number; lng?: number; radiusKm?: number; category?: string }) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['map-data', opts],
    queryFn: () => {
      const params = new URLSearchParams();
      if (opts.lat) params.set('lat', String(opts.lat));
      if (opts.lng) params.set('lng', String(opts.lng));
      if (opts.radiusKm) params.set('radius', String(opts.radiusKm));
      if (opts.category) params.set('category', opts.category);
      return apiGet<MapDataResponse>(`/geo/map-data?${params.toString()}`);
    },
    enabled: isAuthenticated && !!opts.lat && !!opts.lng,
    staleTime: 5 * 60 * 1000,
  });
}
```

**Tests:**
- MapContainer: renders div with map ref
- MapContainer: shows loading state during location fetch
- useMapData: returns data on success
- useMapData: enabled only with lat/lng

## Task 2: Marker + Clustering

**Files:**
- Create: `src/components/map/ProducerMarker.tsx`
- Create: `src/components/map/ClusterLayer.tsx`

**ClusterLayer.tsx (Skizze):**
```typescript
// Use MapLibre's built-in clustering via GeoJSON source
// Or supercluster for advanced features

import Supercluster from 'supercluster';
import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import type { MapDataResponse } from '@/hooks/useMapData';

export function useClusterLayer(map: maplibregl.Map | null, data: MapDataResponse | undefined) {
  const clusterRef = useRef<Supercluster | null>(null);

  useEffect(() => {
    if (!map || !data) return;
    const cluster = new Supercluster({ radius: 50, maxZoom: 16 });
    const points = data.locations.map((loc) => ({
      type: 'Feature' as const,
      properties: { id: loc.id, name: loc.name, offerCount: loc.offers.length },
      geometry: { type: 'Point' as const, coordinates: [loc.longitude, loc.latitude] },
    }));
    cluster.load(points);
    clusterRef.current = cluster;
    // Add to map: source + 2 layers (clusters + cluster-count + unclustered points)
  }, [map, data]);

  return clusterRef;
}
```

**ProducerMarker.tsx (Skizze):**
```tsx
import maplibregl from 'maplibre-gl';
import { useEffect, useRef } from 'react';

export function createProducerMarker(loc: MapDataResponse['locations'][0], onClick: (id: string) => void) {
  const el = document.createElement('div');
  el.className = 'cursor-pointer';
  el.innerHTML = `
    <div class="bg-white rounded-full shadow-lg p-2 border-2 border-primary">
      <span class="text-2xl">${getCategoryEmoji(loc)}</span>
    </div>
  `;
  el.addEventListener('click', () => onClick(loc.id));
  return el;
}
```

## Task 3: Map-Page

**Files:**
- Create: `src/pages/consumer/ConsumerHome.tsx` (enthält Map)
- Create: `src/components/map/MapControls.tsx` (Filter, Radius)
- Create: `src/hooks/useDiscoveryStateMachine.ts` (portiert von 1.0)

**ConsumerHome.tsx (Skizze):**
```tsx
import { useState } from 'react';
import { MapContainer } from '@/components/map/MapContainer';
import { MapControls } from '@/components/map/MapControls';
import { useNavigate } from 'react-router-dom';

export function ConsumerHome() {
  const navigate = useNavigate();
  const [radiusKm, setRadiusKm] = useState(50);
  const [category, setCategory] = useState<string | undefined>();

  return (
    <div className="h-[calc(100vh-4rem)] flex">
      <aside className="w-80 p-4 border-r overflow-y-auto">
        <h2 className="text-xl font-bold mb-4">In deiner Nähe</h2>
        <MapControls radiusKm={radiusKm} onRadiusChange={setRadiusKm} category={category} onCategoryChange={setCategory} />
      </aside>
      <div className="flex-1">
        <MapContainer
          radiusKm={radiusKm}
          category={category}
          onProducerClick={(id) => navigate(`/producer/${id}`)}
        />
      </div>
    </div>
  );
}
```

**Tests:**
- ConsumerHome: renders Map + Controls
- MapControls: slider for radius (10-100km)
- MapControls: category dropdown
- MapContainer: shows loading on first load
- Producer click navigates to producer page

## Definition of Done

- [ ] MapLibre lädt OpenFreeMap-Tiles
- [ ] Geolocation funktioniert (oder Fallback auf Default-Center)
- [ ] Map zeigt Standorte in 50km-Umkreis
- [ ] Cluster funktioniert (Pin-Cluster bei Zoom-Out)
- [ ] Click auf Marker navigiert zu Producer
- [ ] Performance: 100 Marker in <1s
- [ ] Tests: ≥ 70% Coverage
- [ ] All Quality-Gates PASSED
