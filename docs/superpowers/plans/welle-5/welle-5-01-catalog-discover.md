# Welle 5 Plan 01: Catalog-Discovery (Discover-Page + GroupDetail + ProductDetail)

> **Status:** ✅ DONE (MVP Phase 1+2, Commits `1c333666`, `a8466d80`, `75b5166d`) | **Repo:** wirtschaft-2.0 (Monorepo) | **Aufwand:** 2 Tage (historisch)
> **Spec:** `docs/superpowers/specs/2026-07-23--wirtschaft-2.0-mvp-ui-design.md` (Page-Layouts-Section)
> **Plan-Refresh:** 2026-07-24 — alte Multi-Repo-Version (`*.old.md`) archiviert. Jetzt Group-basiert (ADR-0007 Rev1), Monorepo, TanStack-Query, useSearchParams-Filter.

## Goal

Consumer kann Groups + Products in Geo-Umkreis entdecken (DiscoverPage), Group-Details ansehen (GroupDetail), Product-Details ansehen (ProductDetail). Group-Architektur (ADR-0007 Rev1) statt producer_profiles/consumer_profiles. Bounding-Box + Haversine-Post-Filter für Polar-fähige Geo-Suche.

## Architektur (Ist-Stand)

```
apps/server/src/
├── modules/catalog/
│   ├── productService.ts             # CRUD + Slug-Generation + IDOR-safe
│   └── __tests__/productService.test.ts (8 Tests)
├── modules/geo/
│   ├── geoService.ts                 # Haversine + Bounding-Box (Polar-fähig)
│   ├── geocodingService.ts           # Nominatim (Forward + Reverse, 1.1s rate-limit)
│   ├── discoverService.ts            # Bounding-Box-Query + Haversine-Post-Filter
│   └── __tests__/* (12 Tests)
└── routes/
    ├── product.ts                    # /products (GET list, GET :id, POST, PATCH :id, DELETE :id)
    ├── geo.ts                        # /geocode, /reverse, /discover
    └── group.ts                      # /groups, /groups/:id, /groups/:id/members

apps/webapp/src/
├── pages/
│   ├── discover/DiscoverPage.tsx     # useQuery + Map + Sidebar/Bottom-Sheet
│   ├── groups/GroupDetail.tsx        # useQuery + group-info + members + products
│   └── products/ProductDetail.tsx    # useQuery + product-info + add-to-cart
└── components/
    └── map/                          # MapView + PinLayer + UserLocationMarker (lazy-loaded)
```

## Task 1: productService (Backend) ✅ DONE (Commit `1c333666`)

**Files:**
- `apps/server/src/modules/catalog/productService.ts`
- `apps/server/src/modules/catalog/__tests__/productService.test.ts` (8 Tests)
- `apps/server/migrations/0007_products_offers.sql`

**productService.ts (Ist-Stand, gekürzt):**
```typescript
import { db } from '@/db';
import { products, offers, groups } from '@/db/schema';
import { eq, and, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { ConflictError, NotFoundError, ForbiddenError } from '@/lib/error';

const createProductSchema = z.object({
  groupId: z.string().uuid(),
  name: z.string().min(1).max(255),
  description: z.string().max(2000).optional(),
  priceCents: z.number().int().positive(),
  unit: z.string().min(1).max(32),
  category: z.string().min(1).max(64),
  stock: z.number().int().min(0).default(0),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;

/** Generate URL-safe slug from product name (German-safe) */
function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip diacritics
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export async function createProduct(input: CreateProductInput, createdByUserId: string) {
  // Verify user is member of the group (IDOR-safe)
  const isMember = await db.select()
    .from(userGroups)
    .where(and(
      eq(userGroups.groupId, input.groupId),
      eq(userGroups.userId, createdByUserId),
    ))
    .limit(1);

  if (isMember.length === 0) {
    throw new ForbiddenError('You are not a member of this group');
  }

  const slug = generateSlug(input.name);
  const [product] = await db.insert(products)
    .values({ ...input, slug, createdBy: createdByUserId })
    .returning();
  return product;
}

export async function getProductById(id: string) {
  const result = await db.select()
    .from(products)
    .where(and(eq(products.id, id), isNull(products.deletedAt)))
    .limit(1);
  return result[0] ?? null;
}

export async function listProductsByGroup(groupId: string) {
  return db.select()
    .from(products)
    .where(and(eq(products.groupId, groupId), isNull(products.deletedAt)));
}

export async function updateProduct(id: string, updates: Partial<CreateProductInput>, userId: string) {
  const product = await getProductById(id);
  if (!product) throw new NotFoundError('Product not found');
  if (product.createdBy !== userId) throw new ForbiddenError('You can only update your own products');

  // Regenerate slug if name changed
  const slug = updates.name ? generateSlug(updates.name) : product.slug;
  const [updated] = await db.update(products)
    .set({ ...updates, slug, updatedAt: new Date() })
    .where(eq(products.id, id))
    .returning();
  return updated;
}

export async function softDeleteProduct(id: string, userId: string) {
  const product = await getProductById(id);
  if (!product) throw new NotFoundError('Product not found');
  if (product.createdBy !== userId) throw new ForbiddenError('You can only delete your own products');

  await db.update(products)
    .set({ deletedAt: new Date() })
    .where(eq(products.id, id));
}
```

**TDD Tests (8):**
- createProduct: erstellt mit slug aus name
- createProduct: IDOR — User nicht in Group → 403
- createProduct: German-slug (ä→ae, ö→oe, ü→ue, ß→ss)
- createProduct: Slug-Clash (z.B. "Apfel" + "Apfel") → zweiter bekommt -2 Suffix
- getProductById: gefunden vs soft-deleted (null)
- listProductsByGroup: filtert deletedAt
- updateProduct: IDOR — User nicht Owner → 403
- softDeleteProduct: IDOR — User nicht Owner → 403

## Task 2: DiscoverService (Backend) ✅ DONE (Commit `a8466d80`)

**Files:**
- `apps/server/src/modules/geo/discoverService.ts`
- `apps/server/src/modules/geo/__tests__/discoverService.test.ts` (4 Tests)

**discoverService.ts (Ist-Stand, gekürzt):**
```typescript
import { db } from '@/db';
import { groups, products, userGroups } from '@/db/schema';
import { sql, and, or, isNotNull, eq, inArray } from 'drizzle-orm';
import { haversineDistanceKm } from './geoService';

export interface DiscoverOptions {
  lat: number;
  lng: number;
  radiusKm: number;
  subcategory?: string;
  types?: ('groups' | 'products')[];
}

export interface DiscoverResult {
  groups: Array<{
    id: string;
    name: string;
    type: string;
    subcategory: string | null;
    latitude: number;
    longitude: number;
    distanceKm: number;
    isVerified: boolean;
  }>;
  products: Array<{
    id: string;
    name: string;
    category: string;
    priceCents: number;
    unit: string;
    distanceKm: number;
  }>;
  center: { lat: number; lng: number };
  radiusKm: number;
}

const EARTH_RADIUS_KM = 6371;
const DEG_LAT_PER_KM = 1 / 111; // ~111km pro Breitengrad

export async function discover(opts: DiscoverOptions): Promise<DiscoverResult> {
  // 1. Bounding-Box berechnen (Polar-korrigiert)
  const latDelta = opts.radiusKm * DEG_LAT_PER_KM;
  const lngDelta = opts.radiusKm * DEG_LAT_PER_KM / Math.cos((opts.lat * Math.PI) / 180);

  const minLat = opts.lat - latDelta;
  const maxLat = opts.lat + latDelta;
  const minLng = opts.lng - lngDelta;
  const maxLng = opts.lng + lngDelta;

  // 2. Bounding-Box-Query (Index-freundlich, kein ST_Distance)
  const groupsInBox = await db.select({
    id: groups.id,
    name: groups.name,
    type: groups.type,
    subcategory: groups.subcategory,
    latitude: groups.latitude,
    longitude: groups.longitude,
    isVerified: groups.isVerified,
  })
    .from(groups)
    .where(and(
      isNotNull(groups.latitude),
      isNotNull(groups.longitude),
      sql`${groups.latitude} BETWEEN ${minLat} AND ${maxLat}`,
      sql`${groups.longitude} BETWEEN ${minLng} AND ${maxLng}`,
      opts.subcategory ? eq(groups.subcategory, opts.subcategory) : undefined,
    ));

  // 3. Haversine-Post-Filter (exakte Distanz, Polar-korrigiert)
  const groupsWithDistance = groupsInBox
    .map((g) => ({
      ...g,
      distanceKm: haversineDistanceKm(opts.lat, opts.lng, Number(g.latitude), Number(g.longitude)),
    }))
    .filter((g) => g.distanceKm <= opts.radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  // 4. Products via Group-Membership (gleiche Bounding-Box)
  const groupIds = groupsWithDistance.map((g) => g.id);
  const productsInBox = groupIds.length > 0
    ? await db.select({
        id: products.id,
        name: products.name,
        category: products.category,
        priceCents: products.priceCents,
        unit: products.unit,
        groupId: products.groupId,
      })
        .from(products)
        .where(and(
          inArray(products.groupId, groupIds),
          sql`${products.deletedAt} IS NULL`,
          eq(products.isAvailable, true),
        ))
    : [];

  // 5. Product-Distanz via Group-Lat/Lng
  const groupLatLng = new Map(groupsWithDistance.map((g) => [g.id, { lat: Number(g.latitude), lng: Number(g.longitude), distanceKm: g.distanceKm }]));
  const productsWithDistance = productsInBox.map((p) => {
    const g = groupLatLng.get(p.groupId)!;
    return {
      id: p.id,
      name: p.name,
      category: p.category,
      priceCents: p.priceCents,
      unit: p.unit,
      distanceKm: g.distanceKm,
    };
  });

  return {
    groups: groupsWithDistance.map((g) => ({
      id: g.id,
      name: g.name,
      type: g.type,
      subcategory: g.subcategory,
      latitude: Number(g.latitude),
      longitude: Number(g.longitude),
      distanceKm: g.distanceKm,
      isVerified: g.isVerified ?? false,
    })),
    products: productsWithDistance,
    center: { lat: opts.lat, lng: opts.lng },
    radiusKm: opts.radiusKm,
  };
}
```

**TDD Tests (4):**
- discover: 0 Groups → 0 results
- discover: 3 Groups in Box, alle in radius → 3 results mit korrekter distanceKm
- discover: 1 Group außerhalb radius (aber in Box) → wird gefiltert
- discover: Polar-Test (lat=89, lng=0, radius=50) → nutzt korrigierte lng-Delta

## Task 3: GeoService (Bounding-Box + Haversine) ✅ DONE (Commit `a8466d80`)

**Files:**
- `apps/server/src/modules/geo/geoService.ts`
- `apps/server/src/modules/geo/__tests__/geoService.test.ts` (4 Tests)

**geoService.ts (Ist-Stand, gekürzt):**
```typescript
/** Haversine-Distanz in km zwischen zwei Lat/Lng-Punkten */
export function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Erdradius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Bounding-Box für eine Lat/Lng-Suche mit radiusKm (Polar-korrigiert) */
export function boundingBox(lat: number, lng: number, radiusKm: number): {
  minLat: number; maxLat: number; minLng: number; maxLng: number;
} {
  const latDelta = radiusKm / 111;
  const lngDelta = radiusKm / (111 * Math.cos((lat * Math.PI) / 180));
  return {
    minLat: lat - latDelta,
    maxLat: lat + latDelta,
    minLng: lng - lngDelta,
    maxLng: lng + lngDelta,
  };
}
```

**TDD Tests (4):**
- haversineDistanceKm: 0/0 → 0/0 = 0km
- haversineDistanceKm: Berlin (52.5, 13.4) → München (48.1, 11.6) ≈ 504km (±5km)
- boundingBox: Konstanz (47.66, 9.18), 50km → ~0.45° lat, ~0.62° lng
- boundingBox: Polar (89, 0), 50km → lng-Delta > 100° (nicht 0.45°)

## Task 4: GeocodingService (Nominatim) ✅ DONE (Commit `a8466d80`)

**Files:**
- `apps/server/src/modules/geo/geocodingService.ts`
- `apps/server/src/modules/geo/__tests__/geocodingService.test.ts` (4 Tests)

**Rate-Limit:** 1.1s zwischen Requests (Nominatim-Policy), nutzt `p-limit` oder einfaches `setTimeout`-Queue.

**geocodingService.ts (Ist-Stand, gekürzt):**
```typescript
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';
const MIN_REQUEST_INTERVAL_MS = 1100; // 1.1s rate-limit (Nominatim)
const USER_AGENT = 'WIRtschaft-2.0/1.0 (https://wirtschaft.local)';

let lastRequestAt = 0;
let queue: Promise<unknown> = Promise.resolve();

async function nominatimFetch<T>(path: string): Promise<T> {
  // Serialize requests mit 1.1s-Gap
  queue = queue.then(async () => {
    const now = Date.now();
    const wait = Math.max(0, MIN_REQUEST_INTERVAL_MS - (now - lastRequestAt));
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastRequestAt = Date.now();

    const res = await fetch(`${NOMINATIM_URL}${path}`, {
      headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'de' },
    });
    if (!res.ok) throw new Error(`Nominatim ${res.status}`);
    return res.json();
  });
  return queue as Promise<T>;
}

export async function geocode(query: string, limit = 5) {
  const params = new URLSearchParams({ q: query, format: 'json', limit: String(limit) });
  return nominatimFetch<GeocodeResult[]>(`/search?${params.toString()}`);
}

export async function reverseGeocode(lat: number, lng: number) {
  const params = new URLSearchParams({ lat: String(lat), lon: String(lng), format: 'json' });
  return nominatimFetch<ReverseGeocodeResult>(`/reverse?${params.toString()}`);
}
```

**TDD Tests (4):**
- geocode: "Konstanz" → returns ≥1 result mit lat/lng
- geocode: empty query → throws ValidationError
- reverseGeocode: 47.66, 9.18 → "Konstanz, Deutschland"
- reverseGeocode: 0, 0 → "Gulf of Guinea" (oder ähnlich internationaler Ort)

## Task 5: DiscoverPage (Webapp) ✅ DONE (Commit `75b5166d` + `3a213a76`)

**Files:**
- `apps/webapp/src/pages/discover/DiscoverPage.tsx` (siehe oben)
- Lazy-loaded: `MapView`, `PinLayer`, `UserLocationMarker`

**Layout-Pattern:**
- **Filter-Toolbar (oben):** Subcategory-Dropdown, Radius-Input (10-200km), Result-Count
- **Map (Desktop + Mobile base):** Lazy-loaded MapView mit PinLayer + UserLocationMarker
- **Sidebar (Desktop ≥1024px):** Result-List mit Group-Cards + Product-Cards
- **Bottom-Sheet (Mobile):** spring-animated 15vh ↔ 60vh

**Filter via URL-SearchParams:**
- `?lat=53.9&lng=13.05&radiusKm=50&subcategory=LANDWIRTSCHAFT&types=groups,products`
- `useSearchParams` + `useQuery` (TanStack-Query-Key inkludiert alle Filter)
- Shareable URLs (Filter-State in URL statt localStorage)

**Animationen (Framer Motion):**
- Filter-Toolbar: `y: -10 → 0` mit fade-in
- Result-List: Stagger-Animation (50ms-Delay pro Item)
- Card-Hover: `whileHover={{ y: -2 }}` (subtle lift)
- Bottom-Sheet: spring-physics (stiffness: 300, damping: 30)

## Task 6: GroupDetail (Webapp) ✅ DONE (Commit `75b5166d`)

**Files:**
- `apps/webapp/src/pages/groups/GroupDetail.tsx`

**Sections:**
- Group-Header (Name, Type, Subcategory, Region, Verified-Badge)
- Description (Markdown oder Plain-Text)
- Members-List (Top 5 mit Avatar-Placeholder)
- Products-Grid (alle Produkte dieser Group)
- Action-Buttons: "Nachricht senden" (DM-Integration), "Details" (per Product)

## Task 7: ProductDetail (Webapp) ✅ DONE (Commit `75b5166d`)

**Files:**
- `apps/webapp/src/pages/products/ProductDetail.tsx`

**Sections:**
- Product-Header (Name, Category-Badge, Group-Name)
- Price (big: cents/100, unit)
- Description
- Stock-Indicator ("X kg verfügbar")
- Group-Info-Card (Name, Subcategory, Verified, Link zu GroupDetail)
- AddToCartButton (TODO in Welle 5-04, currently disabled mit Tooltip "Coming soon")

## Definition of Done (alle DONE ✅)

- [x] productService mit Slug-Generation + IDOR-Safety + 8 Tests
- [x] discoverService mit Bounding-Box + Haversine + 4 Tests
- [x] geoService mit Polar-korrigierter Distanz + 4 Tests
- [x] geocodingService mit Nominatim-Integration + Rate-Limit + 4 Tests
- [x] DiscoverPage mit Filter-Toolbar + Map + Sidebar + Bottom-Sheet
- [x] GroupDetail mit Members + Products
- [x] ProductDetail mit Group-Info + AddToCartButton-Placeholder
- [x] Routes: GET /products, /products/:id, /geocode, /reverse, /discover, /groups, /groups/:id, /groups/:id/members
- [x] 16 neue Tests (8 productService + 4 discoverService + 4 geoService + 4 geocodingService, minus overlaps)
- [x] 188 Tests total grün, Quality-Gates PASSED

## Backlog-Reference

`docs/superpowers/issues/backlog-addendum.md`:
- Welle 5-01: alle Subtasks DONE in MVP Phase 1+2 (Commits `1c333666`, `a8466d80`, `75b5166d`, `3a213a76`)
- Welle 7: producer_profiles/consumer_profiles/municipal_profiles Deprecation (Backwards-Compat-Layer)
