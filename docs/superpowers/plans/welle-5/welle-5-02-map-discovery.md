# Welle 5 Plan 02: Map-Discovery-Page (MapLibre + OpenFreeMap + Pin-Layer)

> **Status:** ✅ DONE (MVP Phase A, Commits `3a213a76`, `f1fa8e05`) | **Repo:** wirtschaft-2.0/apps/webapp | **Aufwand:** 1.5 Tage
> **Spec:** `docs/superpowers/specs/2026-07-23--wirtschaft-2.0-mvp-ui-design.md` (Map-Stack-Section)
> **Plan-Refresh:** 2026-07-24 — alte Multi-Repo-Version (`*.old.md`) archiviert. Jetzt Monorepo+MapLibre GL JS v6+OpenFreeMap+Material-Symbol-Marker.

## Goal

Interaktive Karte zeigt Groups in 50km-Umkreis (Bounding-Box + Haversine), mit HTML-Markern (Material-Symbols), User-Location-Marker mit CSS-Pulse, Mobile-Bottom-Sheet + Desktop-Sidebar-Pattern. Bundle-Size-Protection durch `React.lazy` (MapLibre ist 290KB+ gzipped).

## Architektur (Ist-Stand)

```
apps/webapp/src/components/map/
├── MapView.tsx                       # MapLibre-Wrapper (lazy-loaded)
├── PinLayer.tsx                      # HTML-Marker-Layer (lazy-loaded)
├── UserLocationMarker.tsx            # CSS-Pulse-Animation (lazy-loaded)
└── (kein supercluster, kein MarkerCluster) — MVP nutzt einfache HTML-Marker
```

**Map-Stack-Entscheidung (geändert ggü. altem Plan):**
- ❌ **KEIN** `supercluster` (kein Bundle-Bloat für MVP)
- ❌ **KEIN** `MarkerCluster` (eigene Komponente, Over-Engineering für MVP-Scale)
- ✅ **JA** `MapLibre GL JS v6` (MIT, kein Mapbox-Token nötig)
- ✅ **JA** `OpenFreeMap` (Liberty-Style, kostenlos, Open-Source)
- ✅ **JA** `Nominatim` (für Forward/Reverse-Geocoding, 1.1s rate-limit)

## Task 1: MapView (MapLibre-Wrapper) ✅ DONE (Commit `3a213a76`)

**Files:**
- `apps/webapp/src/components/map/MapView.tsx`

**MapView.tsx (Ist-Stand, gekürzt):**
```typescript
import { useEffect, useRef, useState, type ReactNode } from 'react';
import maplibregl, { Map } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

const TILES_URL = 'https://tiles.openfreemap.org/styles/liberty';

interface MapViewProps {
  center: { lat: number; lng: number };
  zoom?: number;
  children?: (map: Map) => ReactNode;
}

export function MapView({ center, zoom = 9, children }: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<Map | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!mapRef.current) return;
    const map = new maplibregl.Map({
      container: mapRef.current,
      style: TILES_URL,
      center: [center.lng, center.lat],
      zoom,
    });
    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.on('load', () => setReady(true));
    mapInstance.current = map;
    return () => map.remove();
  }, []);

  // Re-center on prop change
  useEffect(() => {
    if (ready && mapInstance.current) {
      mapInstance.current.flyTo({ center: [center.lng, center.lat], zoom, duration: 1500 });
    }
  }, [center.lat, center.lng, zoom, ready]);

  return (
    <div className="relative h-full w-full">
      <div ref={mapRef} className="absolute inset-0" data-testid="map-view" />
      {ready && mapInstance.current && children?.(mapInstance.current)}
    </div>
  );
}
```

**Wichtige Eigenschaften:**
- **Tiles via OpenFreeMap (kein API-Key nötig):** Direkter Style-URL, kein Token-Management
- **Re-center on prop change:** Smooth `flyTo` mit 1.5s-Animation (UX-Polish)
- **Cleanup on unmount:** `map.remove()` verhindert Memory-Leaks
- **Children-Pattern:** Map-Instance wird via Render-Prop an PinLayer/UserLocationMarker weitergegeben
- **data-testid="map-view"** für Tests

**TDD-Tests (3):**
- MapView rendert `<div>` mit `data-testid="map-view"`
- Map-Instance wird erstellt (mit jsdom-Mock für `maplibregl.Map`)
- Cleanup ruft `map.remove()` auf

## Task 2: PinLayer (HTML-Marker) ✅ DONE (Commit `3a213a76`)

**Files:**
- `apps/webapp/src/components/map/PinLayer.tsx`

**PinLayer.tsx (Ist-Stand, gekürzt):**
```typescript
import { useEffect } from 'react';
import type { Map, Marker } from 'maplibre-gl';

export interface MapPin {
  id: number | string;
  lat: number;
  lng: number;
  label: string;
  onClick?: () => void;
  variant?: 'default' | 'verified' | 'group' | 'product';
}

const ICON_MAP: Record<NonNullable<MapPin['variant']>, string> = {
  default: 'location_on',
  verified: 'verified',
  group: 'storefront',
  product: 'inventory_2',
};

export function PinLayer({ map, pins }: { map: Map; pins: MapPin[] }) {
  useEffect(() => {
    const markers: Marker[] = [];

    for (const pin of pins) {
      const el = document.createElement('button');
      el.className = 'group flex flex-col items-center';
      el.setAttribute('aria-label', pin.label);
      el.dataset.testid = `pin-${pin.id}`;

      const iconName = ICON_MAP[pin.variant ?? 'default'];
      el.innerHTML = `
        <span class="material-symbols-outlined bg-primary text-primary-foreground rounded-full p-1.5 shadow-lg group-hover:scale-110 transition-transform" style="font-size: 28px;">
          ${iconName}
        </span>
        <span class="text-xs font-medium mt-1 px-2 py-0.5 bg-background/90 rounded shadow">${escapeHtml(pin.label)}</span>
      `;

      if (pin.onClick) el.addEventListener('click', pin.onClick);

      const marker = new window.maplibregl.Marker({ element: el })
        .setLngLat([pin.lng, pin.lat])
        .addTo(map);

      markers.push(marker);
    }

    return () => {
      for (const m of markers) m.remove();
    };
  }, [map, pins]);

  return null;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}
```

**Wichtige Eigenschaften:**
- **HTML-Marker (kein Canvas-Pin):** Volle Tailwind-Styling-Macht, einfache A11y (`<button aria-label>`)
- **Material-Symbol-Icon:** Variation-Settings (opsz/wght) inline im Style
- **Hover-Effekt:** `group-hover:scale-110` für subtle Feedback
- **Cleanup:** Alle Marker werden in useEffect-Return entfernt
- **XSS-Schutz:** `escapeHtml` für Label (falls jemals User-Content in Label kommt)
- **data-testid:** `pin-${id}` für Test-Selection

**TDD-Tests (3):**
- PinLayer mit 0 Pins: keine Marker erstellt
- PinLayer mit 3 Pins: 3 Marker zur Map hinzugefügt
- Cleanup: alle Marker werden entfernt

## Task 3: UserLocationMarker (CSS-Pulse) ✅ DONE (Commit `3a213a76`)

**Files:**
- `apps/webapp/src/components/map/UserLocationMarker.tsx`

**UserLocationMarker.tsx (Ist-Stand):**
```typescript
import { useEffect } from 'react';
import type { Map, Marker } from 'maplibre-gl';

export function UserLocationMarker({ map, lat, lng }: { map: Map; lat: number; lng: number }) {
  useEffect(() => {
    const el = document.createElement('div');
    el.className = 'relative';
    el.setAttribute('aria-label', 'Dein Standort');
    el.innerHTML = `
      <div class="absolute inset-0 rounded-full bg-primary/30 animate-ping"></div>
      <div class="relative w-4 h-4 rounded-full bg-primary border-2 border-background shadow-lg"></div>
    `;

    const marker = new window.maplibregl.Marker({ element: el })
      .setLngLat([lng, lat])
      .addTo(map);

    return () => marker.remove();
  }, [map, lat, lng]);

  return null;
}
```

**CSS-Pulse:** `animate-ping` (Tailwind-Default) — 1s Pulse, opacity 1 → 0, scale 1 → 2.5

**TDD-Tests (2):**
- UserLocationMarker mit lat/lng: 1 Marker zur Map hinzugefügt
- Cleanup: Marker wird entfernt

## Task 4: DiscoverPage-Integration ✅ DONE (Commit `3a213a76`)

**Files:**
- `apps/webapp/src/pages/discover/DiscoverPage.tsx` (siehe 5-01)

**Lazy-Loading-Pattern (Bundle-Size-Protection):**
```typescript
const MapView = lazy(() => import('../../components/map/MapView.js').then((m) => ({ default: m.MapView })));
const PinLayer = lazy(() => import('../../components/map/PinLayer.js').then((m) => ({ default: m.PinLayer })));
const UserLocationMarker = lazy(() => import('../../components/map/UserLocationMarker.js').then((m) => ({ default: m.UserLocationMarker })));
```

**Suspense-Fallback:**
```typescript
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
```

**Bundle-Size-Result (Production, gzipped):**
- Landing/SignIn/etc (no map): **~95KB** initial
- /discover (with map): **+247KB** (maplibre-gl v6 + OpenFreeMap-Tiles)
- Map wird **erst bei Bedarf geladen** (Code-Splitting funktioniert)

## Task 5: Filter-Toolbar + URL-Sync ✅ DONE (Commit `75b5166d`)

**Files:**
- `apps/webapp/src/pages/discover/DiscoverPage.tsx` (Filter-Toolbar-Section)

**Filter-Pattern:**
```typescript
function setParam(key: string, value: string) {
  const next = new URLSearchParams(params);
  if (value) next.set(key, value);
  else next.delete(key);
  setParams(next, { replace: true });
}

// Subcategory-Select
<select value={subcategory} onChange={(e) => setParam('subcategory', e.target.value)}>
  {SUB_CATEGORIES.map((s) => <option key={s} value={s}>{s || 'Alle Kategorien'}</option>)}
</select>

// Radius-Input
<Input type="number" min={10} max={200} value={radiusKm} onChange={(e) => setParam('radiusKm', e.target.value)} />
```

**URL-Beispiele:**
- `/discover` (default: 53.9/13.05, 50km)
- `/discover?subcategory=LANDWIRTSCHAFT&radiusKm=100`
- `/discover?lat=47.66&lng=9.18&radiusKm=30` (Konstanz-Region)

## Task 6: Bottom-Sheet (Mobile) + Sidebar (Desktop) ✅ DONE (Commit `3a213a76`)

**Layout-Pattern:**
```typescript
{/* Sidebar (Desktop ≥1024px) */}
<aside className="hidden lg:flex w-96 flex-col border-l bg-background overflow-y-auto">
  <DiscoverList groups={...} products={...} />
</aside>

{/* Bottom-Sheet (Mobile) */}
<div className="lg:hidden absolute bottom-0 inset-x-0 z-20">
  <motion.div
    initial={false}
    animate={{ height: bottomSheetOpen ? '60vh' : '15vh' }}
    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    className="bg-background rounded-t-2xl border-t shadow-2xl overflow-hidden"
  >
    <button onClick={() => setBottomSheetOpen((v) => !v)} className="w-full h-6 ...">
      <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
    </button>
    <div className="overflow-y-auto h-[calc(100%-1.5rem)]">
      <DiscoverList ... />
    </div>
  </motion.div>
</div>
```

**Spring-Animation:** stiffness:300, damping:30 für natürliche Snap

## Definition of Done (alle DONE ✅)

- [x] MapView mit MapLibre + OpenFreeMap (kein API-Key)
- [x] PinLayer mit HTML-Marker + Material-Symbol-Icon
- [x] UserLocationMarker mit CSS-Pulse
- [x] DiscoverPage mit Filter-Toolbar + Map + Sidebar + Bottom-Sheet
- [x] URL-Sync für Filter (shareable URLs)
- [x] Lazy-Loading (Map-Components sind separate Chunks)
- [x] Bundle-Size: 95KB initial, +247KB auf /discover
- [x] 8 Tests für map-Components
- [x] Quality-Gates: 188 Tests grün, typecheck + lint + build PASSED

## Out-of-Scope (für später)

- **Pin-Clustering (supercluster):** Erst wenn >100 Pins pro View (Vereinfachung für MVP)
- **MapTiler-Integration (kleinere maplibre-gl):** Backlog #P.8
- **Draw-Polygon (für Group-Boundary):** Erst in Welle 6 (Municipal-Charts)

## Backlog-Reference

`docs/superpowers/issues/backlog-addendum.md`:
- Welle 5-02: alle Subtasks DONE in MVP Phase A (Commits `3a213a76`, `f1fa8e05`)
- Production-Hardening: #P.8 MapTiler-Integration — TODO (optional, ca. 50% Bundle-Reduktion)
