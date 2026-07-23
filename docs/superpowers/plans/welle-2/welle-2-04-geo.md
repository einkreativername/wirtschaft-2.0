# Welle 2 Plan 04: Modul geo (Distance + Map-Data + Search)

> **Status:** Draft | **Repo:** wirtschaft-server | **Aufwand:** 1.5 Tage
> **Spec:** `docs/superpowers/specs/welle-2/README.md` (Modul 4)

## Goal

`geo`-Modul: Distanz-Berechnung, Map-Data-Endpoint (50km-Discovery), Search-Service.

## Architecture

```
src/modules/geo/
├── geoService.ts          # Haversine-Distance, Bounding-Box
├── mapDataService.ts      # /api/geo/map-data (50km)
├── searchService.ts       # Volltext + Filter
├── errors.ts
└── __tests__/
```

## Task 1: geoService (Distance + Bounding-Box)

**Files:**
- Create: `src/modules/geo/geoService.ts`
- Create: `src/modules/geo/__tests__/geoService.test.ts`

**geoService.ts (Skizze):**
```typescript
const EARTH_RADIUS_KM = 6371;

export function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng/2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isWithinRadius(distanceKm: number, maxKm = 50): boolean {
  return distanceKm <= maxKm;
}

export function boundingBox(lat: number, lng: number, radiusKm: number) {
  // Simplified: 1° latitude ≈ 111 km
  const latBuffer = radiusKm / 111;
  const lngBuffer = radiusKm / (111 * Math.cos(lat * Math.PI / 180));
  return {
    minLat: lat - latBuffer, maxLat: lat + latBuffer,
    minLng: lng - lngBuffer, maxLng: lng + lngBuffer,
  };
}

export const geoService = {
  haversineDistance,
  isWithinRadius,
  boundingBox,
  async distanceBetweenProducers(producerAId: bigint, producerBId: bigint) {
    // DB-Query
  },
};
```

**Tests (kritisch, ≥ 95% Coverage per ADR-0009):**
- haversineDistance: known distances (Berlin-Paris ≈ 878km, etc.)
- isWithinRadius: 50km hard limit
- boundingBox: known coordinates

## Task 2: mapDataService (50km-Discovery)

**Files:**
- Create: `src/modules/geo/mapDataService.ts`
- Create: `src/modules/geo/__tests__/mapDataService.test.ts`

**mapDataService.ts (Skizze):**
```typescript
export const mapDataService = {
  async getNearbyLocations(opts: {
    userLat: number;
    userLng: number;
    radiusKm?: number; // default 50
    category?: string;
  }) {
    const { userLat, userLng, radiusKm = 50, category } = opts;
    const bbox = boundingBox(userLat, userLng, radiusKm);

    // 1. Fetch all active locations in bounding box (DB-Index-Hit)
    const candidates = await db.select().from(pickupLocations)
      .where(and(
        eq(pickupLocations.isActive, true),
        whereActive(pickupLocations.deletedAt),
        gte(pickupLocations.latitude, bbox.minLat),
        lte(pickupLocations.latitude, bbox.maxLat),
        gte(pickupLocations.longitude, bbox.minLng),
        lte(pickupLocations.longitude, bbox.maxLng),
      ));

    // 2. Filter by exact distance (Haversine)
    const within = candidates
      .map(loc => ({ ...loc, distance: haversineDistance(userLat, userLng, loc.latitude!, loc.longitude!) }))
      .filter(loc => loc.distance <= radiusKm)
      .filter(loc => category ? /* check offers with category */ true : true);

    // 3. Enrich with offers
    return within;
  },

  async getLocationDetail(id: bigint) {
    // 1. Location + Producer-Profile + current Offers
  },
};
```

**Tests:**
- Returns locations within 50km radius
- Excludes locations outside radius
- Includes active offers
- Empty result if no locations

## Task 3: searchService (Volltext + Filter)

**Files:**
- Create: `src/modules/geo/searchService.ts`
- Create: `src/modules/geo/__tests__/searchService.test.ts`

**searchService.ts (Skizze):**
```typescript
export const searchService = {
  async searchProducts(opts: {
    query?: string;
    category?: string;
    lat?: number;
    lng?: number;
    radiusKm?: number;
    minPrice?: number;
    maxPrice?: number;
    bioOnly?: boolean;
    availableOnly?: boolean;
    verifiedOnly?: boolean;
    tags?: string[];
    sortBy?: 'distance' | 'price' | 'name' | 'newest';
  }) {
    // Build Drizzle-WHERE-Clause
    const where = and(
      // ... all filters
    );

    let query = db.select().from(products).where(where);

    // Sort
    if (opts.sortBy === 'price') query = query.orderBy(asc(products.price));
    else if (opts.sortBy === 'name') query = query.orderBy(asc(products.name));
    // ...

    return query.limit(100);
  },

  async searchProducers(opts: { query?: string; lat?: number; lng?: number; radiusKm?: number }) {
    // Similar for producer_profiles
  },

  async getSearchSuggestions(partial: string) {
    // Auto-Complete: name-StartsWith or contains
  },

  async getFilters() {
    // Aggregate filter options
    // - distinct categories
    // - price range
    // - tags
    // - regions
  },
};
```

**Tests:**
- searchProducts: text match
- searchProducts: category filter
- searchProducts: geo filter (within radius)
- searchProducts: bio-only filter
- searchProducts: sort by distance (when lat/lng given)
- searchProducers: geo + text
- getFilters: returns aggregated options

## Task 4: Routes

**Files:**
- Create: `src/routes/geo.ts`
- Tests

**routes/geo.ts (Skizze):**
- GET /api/geo/map-data?lat=&lng=&radius=&category= (public)
- GET /api/geo/locations/:id (public)
- GET /api/geo/geocode?address= (public, Nominatim-Proxy)
- GET /api/geo/producers (public)
- GET /api/geo/producers/:id (public, public producer profile)

## Definition of Done

- [ ] 3 Services (geo, mapData, search)
- [ ] Routes: ~6 Endpoints
- [ ] Tests: geoService ≥ 95%, others ≥ 80%
- [ ] Performance: 50km-Search < 200ms für 100 Standorte
- [ ] All Quality-Gates PASSED
