# WIRtschaft 2.0 — MVP Discovery-Plan

> **Status:** Draft (2026-07-23) | **Aufwand:** ~8-9 Tage (Solo) | **Phasen:** 6
> **Fokus:** User können sich registrieren + Rolle/Profil/Standort konfigurieren + auf Karte ansehen + alle sichtbaren User/Angebote/Standorte entdecken

## Konzept

Drei User-Journeys im MVP:
1. **Registrierung + Onboarding:** Email-Signup → Rolle wählen → Profil anlegen → Standort setzen
2. **Karte:** User sieht alle öffentlichen Groups + Produkte in 50km-Umkreis auf interaktiver Karte
3. **Discovery:** Click auf Pin → Group/Produkt-Details → Kontakt-Möglichkeit

## Technologie-Stack (research-basiert, 2026)

| Komponente | Wahl | Begründung |
|------------|------|------------|
| **Map-Library** | MapLibre GL JS v5 | WebGL, Vector-Tiles, MIT-Lizenz, 2026er Empfehlung für Data-Dense Apps |
| **Tile-Provider** | OpenFreeMap / Stadia Maps | Kostenlose Vector-Tiles, kein API-Key, GDPR-konform |
| **Geocoding** | Nominatim (OSM) | Kostenlos, OSM-Daten, Forward + Reverse Geocoding, REST API |
| **Map-Style** | OpenFreeMap "Liberty" | Schlicht, gut für Regional-Apps |
| **Webapp-State** | TanStack Query v5 | Server-State-Cache, Background-Refetch (bereits in webapp) |
| **Forms** | react-hook-form + Zod | Type-safe, validierung (bereits in Welle 4 Plan) |
| **UI** | shadcn/ui + Material Symbols | M3-Tokens, Icon-System (Welle 4 Plan 04) |

## Phasen

### Phase 0: Spec-Pack-Update (0.5 Tage)
- ADR-0009 (neu): MVP-Discovery-Scope
- Plan-File: mvp-discovery-plan.md (dieser File)
- Issue-Backlog: neue Sub-Issues für MVP-Phasen

### Phase 1: Server — Catalog (Product + Offer + Stock) [2 Tage]

**Schema (Migration 0007):**
```sql
products (
  id BIGSERIAL PRIMARY KEY,
  group_id BIGINT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE,
  description TEXT,
  category VARCHAR(64),              -- 'GEMUESE', 'BROT', 'MOEBEL', 'WERKZEUG', ...
  unit VARCHAR(32) NOT NULL DEFAULT 'stueck',  -- 'kg', 'liter', 'stueck'
  price_cents BIGINT NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'EUR',
  image_url TEXT,
  is_organic BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  stock_quantity INTEGER NOT NULL DEFAULT 0,    -- -1 = unlimited
  min_order_quantity INTEGER NOT NULL DEFAULT 1,
  created_at, updated_at, deleted_at
)

offers (
  id BIGSERIAL PRIMARY KEY,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  pickup_location_id BIGINT REFERENCES pickup_locations(id),
  available_from TIMESTAMPTZ NOT NULL,
  available_until TIMESTAMPTZ,
  quantity INTEGER NOT NULL,
  reserved_quantity INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(16) NOT NULL DEFAULT 'AVAILABLE',  -- AVAILABLE, RESERVED, SOLD_OUT, EXPIRED
  created_at, updated_at, deleted_at
)
```

**Services:**
- `productService.ts`: CRUD mit IDOR-Check (nur Group-Members STAFF+ können erstellen)
- `offerService.ts`: Lifecycle-Management (AVAILABLE → RESERVED → SOLD_OUT)

**Routes:**
- `GET /products?groupId=&category=&lat=&lng=&radius=` (öffentlich, mit Geo-Filter)
- `GET /products/:id` (Detail-View)
- `POST /products` (auth + STAFF-Check)
- `PATCH /products/:id` (auth + STAFF-Check)
- `POST /offers` (auth + STAFF-Check)

### Phase 2: Server — Geo-Service (Haversine + Geocoding + Map-Discovery) [1.5 Tage]

**Service:**
- `geoService.ts`: Haversine-Distance-Berechnung
- `geocodingService.ts`: Nominatim-Wrapper (Forward + Reverse)
- `mapDataService.ts`: Map-Discovery-Aggregation (Groups + Products + Locations in Bounding-Box)

**Routes:**
- `GET /geocode?q=Demmin` (Forward-Geocoding)
- `GET /reverse?lat=&lng=` (Reverse-Geocoding)
- `GET /discover?lat=&lng=&radius=50&types=groups,products,locations` (Map-Discovery)

**Nominatim-Integration:**
- Public API für Dev (Rate-Limit 1 req/sec beachten)
- Self-Hosted Nominatim in Production (Welle 8 Hardening)

### Phase 3: Webapp — Foundation [1 Tag]

**Files:**
- `apps/webapp/src/lib/api.ts` (axios/fetch-Wrapper mit Bearer + 401-Refresh)
- `apps/webapp/src/lib/query-client.ts` (TanStack-Query-Setup)
- `apps/webapp/src/router.tsx` (React-Router v7 mit Protected-Routes)
- `apps/webapp/src/main.tsx` (Update mit QueryClientProvider + RouterProvider)

**Routes (Webapp):**
- `/` → Landing (public)
- `/signin`, `/signup` (public)
- `/onboarding` (auth-required, Multi-Step)
- `/discover` (auth-required, Map-Discovery)
- `/groups/:id` (auth-required, Group-Detail)
- `/products/:id` (auth-required, Product-Detail)
- `/me` (auth-required, eigenes Profil)

### Phase 4: Webapp — Auth-Pages + Onboarding-Wizard [1.5 Tage]

**Auth-Pages:**
- `/signin`: Email + Password, Login-Button, Link zu /signup
- `/signup`: Email + Password + firstName, Register-Button, Link zu /signin

**Onboarding-Wizard (3 Steps):**
- **Step 1 (Rolle):** Wähle Consumer (default) / Municipal / Business + Business-Subcategory
- **Step 2 (Profil):** Name, Beschreibung, Foto-URL (Upload via Welle 4 Plan 07)
- **Step 3 (Standort):** PLZ-Input → Nominatim-Geocoding → "Mein Standort: Demmin, MV"
  - Set Group-Coverage (Default: 50km)

**Files:**
- `apps/webapp/src/pages/auth/SignIn.tsx`
- `apps/webapp/src/pages/auth/SignUp.tsx`
- `apps/webapp/src/pages/onboarding/OnboardingWizard.tsx`
- `apps/webapp/src/components/onboarding/RoleStep.tsx`
- `apps/webapp/src/components/onboarding/ProfileStep.tsx`
- `apps/webapp/src/components/onboarding/LocationStep.tsx`

### Phase 5: Webapp — Map-Discovery (MapLibre + Pins) [1.5 Tage]

**Files:**
- `apps/webapp/src/pages/discover/DiscoverPage.tsx` (Map + Sidebar)
- `apps/webapp/src/components/map/MapView.tsx` (MapLibre-Wrapper)
- `apps/webapp/src/components/map/PinLayer.tsx` (Group- + Product-Pins)
- `apps/webapp/src/components/discover/DiscoverSidebar.tsx` (Liste + Filter)
- `apps/webapp/src/components/discover/ResultCard.tsx` (Group/Product/Location-Card)
- `apps/webapp/src/components/discover/DetailDrawer.tsx` (Klick-Pin → Detail)

**Features:**
- Karte zentriert auf User-Standort (mit Permission-Request)
- Pins: Group (mit Subcategory-Icon), Product (mit Preis-Tag)
- Sidebar: List-View mit allen Ergebnissen + Filter (Typ, Subcategory, Entfernung)
- Click auf Pin → Detail-Drawer (rechts)
- Click auf Group-Card → `/groups/:id`

**Dependencies:**
- `maplibre-gl` (~290KB)
- `react-map-gl` (React-Wrapper)

### Phase 6: E2E-Test + Polish [0.5 Tage]

**E2E-Tests (Playwright):**
- Signup-Flow
- Onboarding-Wizard (alle 3 Steps)
- Discover-Page (Karte lädt, Pins sichtbar, Click funktioniert)

**Lighthouse-Score:**
- Performance ≥ 80
- Accessibility ≥ 90
- Best Practices ≥ 90

**Mobile-Responsive Check:**
- Karte auf Mobile (Touch-Gesten, Pinch-to-Zoom)
- Sidebar als Bottom-Sheet auf Mobile

## Risiken + Mitigations

| Risiko | Mitigation |
|--------|------------|
| Nominatim-Rate-Limit (1 req/sec public) | Debounce + Caching, Self-Hosted in Production |
| MapLibre Bundle-Size (290KB) | Lazy-Loading, Code-Splitting, nur auf Discover-Page |
| Geocoding-Genauigkeit für rurale DE | Fallback: User kann Coords manuell setzen (Lat/Lng-Input) |
| Multi-Rolle-User-Confusion im UI | Group-Switcher im Header (Welle 4+) |
| Group-Verification-Status (verified vs nicht) | Visual-Badge im UI, Filter "Nur verifizierte" |

## Success-Kriterien

MVP ist "done" wenn:
- [ ] User kann sich registrieren (Email + Password)
- [ ] Onboarding-Wizard: Rolle → Profil → Standort
- [ ] Discover-Page zeigt Karte mit Pins (User-Standort zentriert)
- [ ] Filter: Type (Group/Product/Location), Subcategory, Radius
- [ ] Click auf Pin → Detail-Drawer mit Group/Product-Info
- [ ] 90+ Tests (Server + Webapp + E2E)
- [ ] Lighthouse-Score ≥ 80
- [ ] Live-Test mit 5+ Mock-Groups (verschiedene Subcategories) in 50km-Radius

## Was NICHT im MVP ist (für spätere Wellen)

- Welle 3: Realtime-Updates (Socket.io: neue Produkte erscheinen live auf Karte)
- Welle 4: Push-Notifications, CookieConsent
- Welle 5: Cart + Checkout + Stripe
- Welle 6: Admin-Dashboard, Marketing-Landing, Public-Pages
- Welle 7: Daten-Migration von 1.0
- Welle 8: Cutover, Monitoring, Backup, Runbook
- Direct-Messaging zwischen Usern
- Reviews + Ratings
- Favoriten/Wishlist
- Search-as-you-type (separate Search-Service in Welle 2 Plan 04)

## Dependencies

**Welle 1 (abgeschlossen):**
- ✅ Auth, DB, Workers, Cache, Uploads

**Welle 2 Plan 01 (abgeschlossen):**
- ✅ Group-Architektur (ADR-0007 Rev1)
- ✅ User-Service, Group-Service

**Welle 2 Plans 02-04 (jetzt):**
- Plan 02: Catalog (Product + Offer) ← Phase 1
- Plan 03: Pickup (Location) ← Phase 1
- Plan 04: Geo (Haversine + Map-Discovery) ← Phase 2

**Welle 3-5 (nach MVP):**
- Realtime, Webapp-Pages, PWA, Auth-Pages (Phase 3-5)

## Notes

- Fokus auf **Schnelligkeit zum ersten Live-Demo**: Mit MVP-Daten kann Sebi 5-10 Mock-Groups anlegen und die Karte mit anderen explorieren
- Kein OAuth, kein Push, kein Stripe im MVP — das sind Post-MVP-Features
- Geo-Stack (MapLibre + Nominatim) ist DSGVO-konform und ohne externe Tracker
- Tests decken Server + Webapp + E2E ab, aber nicht 100% Coverage-Ziel (Priorität: Happy-Paths)
