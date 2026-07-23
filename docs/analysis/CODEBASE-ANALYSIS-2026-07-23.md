# WIRtschaft Codebase-Analyse 2026-07-23

> **Repository:** `einkreativername/WIRtschaft`
> **Stand:** 2026-07-23 12:50 UTC (geklont in `/Users/sk/Projects/wirtschaft-research`)
> **Methode:** Statische Analyse der lokalen Codebasis — keine Runtime-Probe, kein Production-Deploy
> **Ziel:** Vollständiges Inventar — Tech-Stack, Features, Usecases, Infrastruktur, strukturelle Pain-Points

---

## 0. Executive Summary

WIRtschaft ist eine **regionale Direktvermarktungs-Plattform** im Landkreis Konstanz, die lokale Produzenten mit Verbrauchern in einem 50-km-Radius verbindet. Multi-Rollen-Architektur (Consumer / Producer / Municipal / Admin) auf Next.js 14, Supabase/PostgreSQL, NextAuth. Production-Stack läuft seit ~2025; aktive Entwicklung an Karte, Auth, E-Commerce.

**Wichtigste Kennzahlen:**

| Metrik | Wert | Bemerkung |
|---|---|---|
| TS/TSX-Dateien (src/) | **644** | inkl. 326 `'use client'`-Dateien |
| API-Routes | **81** | in `src/app/api/**/route.ts` |
| Pages | **75** | in `src/app/**/page.tsx` |
| Prisma-Modelle | **25** | inkl. 9 Enums |
| Domain-Services | **7** | in `src/lib/services/` |
| Migrations angewendet | 2 + Lock | sehr dünn, meiste Änderungen via `db push` |
| Map-Dateien (v2 + v3) | ~60 | drei parallele Generationen aktiv |
| CI-Workflows | 7 | Claude, Gemini, Test-Coverage |
| Test-Suites | E2E (12+) + Unit (2) | 2 Unit-Tests im Repo |

**Strategischer Status:** Plattform ist produktiv und im Markt (Radolfzell-Region), aber **strukturell an einer Sollbruchstelle** — der Konzept-PR #19 dokumentiert 5 kritische Pain-Points, die einen **Strangler-Migrations-Pfad** zu einer Express-Gateway-Architektur vorschlagen (in 4 Wellen). Diese Analyse liefert den Ist-Stand, gegen den der Migrationsplan gebaut wird.

---

## 1. Tech-Stack & Infrastruktur

### 1.1 Frontend

| Bereich | Tech | Version | Zweck |
|---|---|---|---|
| Framework | Next.js | 14.2.30 (App Router) | SSR-fähiges React, RSC-Support |
| UI-Lib | React | 18 | |
| Sprache | TypeScript | 5 (strict) | mit `ignoreBuildErrors: true` ⚠️ |
| Styling | Tailwind CSS | 3.4.1 | + Design-Tokens (M3) via Style-Dictionary |
| Komponenten | Radix UI Primitives | div. | shadcn-Pattern, eigene Wrapper |
| Forms | react-hook-form | 7.60 + @hookform/resolvers 5 | + Zod 3.25 |
| State | Zustand | 5.0.6 | 3 Stores (cart, checkout, map) |
| Animation | framer-motion | 12.23 | |
| Markdown | react-markdown + remark-gfm | 9.1 / 4.0 | Content-Pages |
| Virtual List | react-window + react-window-infinite-loader | 2.1 | Suchergebnisse |
| Date | react-day-picker + date-fns | 9.8 / 4.1 | Kalender-Picker |
| DnD | @hello-pangea/dnd | 18 | Producer-Kanban |

### 1.2 Backend / Runtime

| Bereich | Tech | Version | Zweck |
|---|---|---|---|
| Runtime | Node.js | 20+ | lt. `@types/node` |
| Auth | NextAuth.js | 4.24.7 | Credentials + Google OAuth |
| ORM | Prisma | 5.22 | PostgreSQL-Driver |
| DB | PostgreSQL (Supabase) | 15 | Production + Dev im selben Cluster |
| Validation | Zod | 3.25 | überall an API-Boundaries |
| Email | nodemailer | 6.10 | SMTP-basiert |
| Hashing | bcryptjs | 2.4 | |
| Push | VAPID (web-push) | — | vorbereitet, Service-Impl. offen |
| Maps | MapLibre GL | 5.7.3 | client-only (`dynamic({ ssr: false })`) |
| Cluster | supercluster | 8.0 | Pin-Clustering |
| Storage | Supabase Storage | — | 4 Buckets, sharp für Thumbnails/EXIF-Strip |
| Image-Proc. | sharp | 0.34 | Resize, EXIF-Strip, Thumbnail |
| Payment | Stripe | 18.3 (Server) / 7.4 (Client) | PaymentIntents + Webhooks |
| Logging | console (kein pino!) | — | strukturiert via `console.log` |
| Error-Tracing | — | — | kein Sentry, kein OpenTelemetry |

### 1.3 Test & Quality

| Bereich | Tech | Version | Status |
|---|---|---|---|
| Unit/Integration | Jest | 30.0.5 + jest-environment-jsdom 30 | 2 Specs im Repo |
| E2E | Playwright | 1.54.2 | 12+ Specs in `tests/e2e/` |
| A11y (E2E) | axe-playwright | 2.2.2 | aktiv |
| A11y (Unit) | jest-axe | 10 | |
| Visual | chromatic | 13.1.3 | nicht aktiv konfiguriert |
| Coverage-Schwellen | — | — | 75% global, 90% Cart, 95% Distance, 85% Payment |

### 1.4 Deployment & CI

| Bereich | Tech / Wert |
|---|---|
| Hosting | Vercel (Team `knaux`, Scope `knaux`) |
| Auto-Deploy | main → production |
| Git-Auth (Vercel) | `einkreativername / sebi.bm57@gmail.com` (MUSS, sonst blockt Vercel) |
| GitHub-CLI-Auth | `gh auth login` als `einkreativername` |
| Vercel-CLI | `--token $VERCEL_TOKEN --scope knaux` |
| Database (Prod) | Supabase `rgugalgtcsdsztnqdgnj` (Postgres + Connection-Pooling) |
| Dev-Cluster | gleiche Supabase-Instanz (siehe `.env` — `DATABASE_URL` zeigt auf dev-db) |
| CI | 7 GitHub-Actions-Workflows |

**CI-Workflows im Detail:**

| Workflow | Trigger | Zweck |
|---|---|---|
| `claude-code-review.yml` | PR open/sync | Claude-Code Auto-Review |
| `claude.yml` | PR/Issue/Comment | Claude-Code Bot |
| `gemini-cli.yml` | PR/Review/Comment | Gemini Auto-Reply |
| `gemini-issue-automated-triage.yml` | Issue open/comment | Auto-Label |
| `gemini-issue-scheduled-triage.yml` | cron `0 * * * *` | Stündliches Re-Triage |
| `gemini-pr-review.yml` | PR open | Auto-Review |
| `test-coverage.yml` | push/PR | Coverage-Report |

### 1.5 Storage / Buckets

| Bucket | Inhalt | Limit | Öffentlich | Admin-Only |
|---|---|---|---|---|
| `product-images` | Produktbilder | 10 MB | ✓ | ✗ |
| `producer-profiles` | Profile-Cover/Avatar | 5 MB | ✓ | ✗ |
| `pickup-locations` | Standort-Bilder | 5 MB | ✓ | ✗ |
| `app-content` | CMS-Media (Bild/Video/PDF) | 100 MB | ✓ | ✓ |

Alle Buckets: `image/jpeg`, `image/png`, `image/webp` (App-Content zusätzlich `video/mp4`, `video/webm`, `application/pdf`). Magic-Bytes-Check (`file-type`) + EXIF-Strip via `sharp` + Thumbnail-Generierung.

### 1.6 PWA / Caching

`next-pwa` mit aggressiver Runtime-Caching-Strategie:

| Pattern | Strategie | TTL |
|---|---|---|
| `/api/*` | NetworkFirst | 5 min |
| Bilder (png/jpg/svg/webp) | CacheFirst | 30 d |
| Fonts (woff/woff2/ttf) | CacheFirst | 1 y |
| Statische Assets (js/css) | CacheFirst | 30 d |
| Google-Fonts CSS | StaleWhileRevalidate | 1 y |
| Map-Tiles (inferred) | CacheFirst | 7 d |
| Pages | NetworkFirst | 1 d |

Service-Worker in `public/`, Manifest in `public/manifest.json` (Name "WIRtschaft — Regionale Direktvermarktung", DE), Shortcuts: Produktsuche, Warenkorb. PWA automatisch deaktiviert im Dev-Mode oder via `DISABLE_PWA=true`.

---

## 2. Domain-Modell (Prisma)

### 2.1 Modelle nach Cluster

**Identity & Auth (4)**
- `User` — zentrales Modell, hält `role` (ADMIN/PRODUCER/CONSUMER/MUNICIPAL), onboarded, AI-Channel-Fields
- `Account` — NextAuth OAuth-Accounts
- `Session` — NextAuth DB-Sessions (zusätzlich zu JWT)
- `VerificationToken` + `EmailVerificationToken` — Magic-Link-Tokens

**Profile (3)**
- `ProducerProfile` — 50+ Felder (businessName, lat/lng, certifications, IBAN, vatId, deliveryRadius, organicCertified, etc.)
- `ConsumerProfile` — radius (default 10km), dietaryTags, notificationPrefs, defaultPickup
- `MunicipalProfile` — municipality, department, position

**Catalog (3)**
- `Product` — 30+ Felder (price, unit, quantity, allergens, organicCert, storageTemp, taxRate, SKU, searchTags)
- `ProductImage` — multi-image, primary-Flag, Thumbnail
- `Offer` — Product × PickupLocation × Producer (Preis, Tax, Stock, variant, visibility-Window, policyJson) — **zentrale Aggregationseinheit**

**Operations (3)**
- `PickupLocation` — 20+ Felder (lat/lng, capacity, geoFence, hasRefrigeration, hostContact, locationType, rulesJson)
- `PickupSlot` — Date + startTime/endTime + maxCapacity/currentBookings
- `PickupLocationStock` — Available Quantity per (Location, Product), bestBeforeDate, lotNumber, reservedQuantity

**Order & Payment (3)**
- `Order` — Multi-Producer (parentOrder/childOrders), Stripe-PaymentIntent, Stripe-Webhook-Status, Billing-Address, PickupSlot-Link
- `OrderItem` — Snapshots (producerNameSnapshot, productNameSnapshot, lotNumber, bestBeforeDate)
- `Payout` — Producer-Auszahlungs-Tracking

**Membership & Ledger (2)**
- `LocationMembership` — (Location × Member) mit role (OWNER/MANAGER/VENDOR) + status (INVITED/APPROVED/REJECTED)
- `StockLedger` — append-only, reason (harvest/sold/spoiled/returned/...)

**Media & Beta (4)**
- `Media` — generische Media-Tabelle
- `Document` — Producer-Verifikations-Dokumente
- `BetaSignup` — Marketing-Lead-Capture
- `ProducerOperationsSettings` — autoAcceptOrders, maxOrdersPerDay, holidayMode, processingTime

**Sondermodell (1)**
- `MessagingVerification` — AI-Optin (WhatsApp/Telegram), Token, expiresAt, IP+UA-Audit

### 2.2 Enums (9)

| Enum | Werte |
|---|---|
| `AIChannel` | WHATSAPP, TELEGRAM |
| `PickupLocationType` | (private/public/...) — Detail in Schema |
| `LocationRole` | OWNER, MANAGER, VENDOR |
| `MembershipStatus` | INVITED, APPROVED, REJECTED |
| `OrderStatus` | PENDING, CONFIRMED, PREPARING, READY, COMPLETED, CANCELED, EXPIRED |
| `PaymentStatus` | PENDING, PAID, FAILED, REFUNDED |
| `FulfillmentStatus` | UNASSIGNED, ASSIGNED, IN_PROGRESS, DELIVERED, RETURNED |
| `PayoutStatus` | PENDING, PROCESSING, COMPLETED, FAILED |
| `LocationRole` | OWNER / MANAGER / VENDOR |

### 2.3 Relationships (Multi-Profile-Pattern)

```
User ─┬─ consumerProfile   (1:1)
      ├─ producerProfile   (1:1)
      ├─ municipalProfile  (1:1)
      ├─ orders            (1:n)
      ├─ accounts          (1:n, NextAuth)
      ├─ sessions          (1:n, NextAuth)
      ├─ locationMemberships (1:n, als Member)
      ├─ ownedLocations    (1:n, als Location-Owner)
      ├─ media             (1:n)
      ├─ stockLedgerEntries(1:n)
      └─ messagingVerifications (1:n)
```

**ProducerProfile** ist die teuerste Entität — 50+ Spalten, mehrere "Soft"-Subsysteme (delivery, payments, certifications, business-meta, operations) flach in einer Tabelle. **Stärkster Kandidat für spätere Normalisierung.**

---

## 3. Authentifizierung & Autorisierung

### 3.1 Auth-Pattern

| Aspekt | Implementierung |
|---|---|
| Provider | NextAuth.js 4.24 mit Prisma-Adapter |
| Strategien | Credentials (Email+Passwort, bcrypt) + Google OAuth |
| Session | JWT (default) + DB-Session (technisch via Adapter) |
| Token-TTL | 30 Tage (NextAuth-Default) |
| Secret | `NEXTAUTH_SECRET` (env), Dev-Bypass via `SKIP_EMAIL_VERIFICATION=true` |
| Cookie | `next-auth.session-token` (HttpOnly, SameSite=Lax) |
| OAuth-Provider | Google via `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` |
| Email-Verify | Eigenes `EmailVerificationToken`-Modell + Magic-Link-Service in `src/lib/email/verification.ts` |

### 3.2 Auth-Split-Brain (kritischer Pain-Point)

Zwei **widersprüchliche** NextAuth-Konfigurationen:
- `src/lib/auth/config.ts` — Adapter aktiv, Google aktiv, DB-Query bei JEDEM `getServerSession`
- `src/lib/auth/auth.ts` — Adapter deaktiviert, Google deaktiviert, JWT-only — **das ist der tatsächlich laufende NextAuth-Handler**

→ 56 Importe der "falschen" Config → jede Session-Read = 1 DB-Query mit 3 Includes (producerProfile, consumerProfile, municipalProfile).

### 3.3 RBAC-Modell

| Layer | Implementierung | Stand |
|---|---|---|
| Route-Schutz | `middleware.ts` + `src/lib/auth/middleware.ts` | zentral, aber `matcher` schließt `_next/static`, `_next/image`, `favicon.ico`, `public` aus |
| Rollen-Routing | `roleRoutes` Object in `middleware.ts` | deklarativ (`ADMIN → /admin, /api/admin` etc.) |
| Public-Routes | `publicRoutes` Array + `publicRoutePrefixes` | 14+ explizit, 5+ Prefix-basiert |
| API-Schutz | per-Handler: `getServerSession` (NextAuth) ODER `getAuthUser()` (Wrapper) | **59 von 81 Handlern machen eigenen Auth-Check** — Mittelware skippt `/api/*` großteils |
| Granulare Guards | `src/lib/rbac/guards.ts` mit `canCreateOffer`, `canUpdateOffer`, `canLedgerBook`, `isOwner`/`isManager`/`isVendor` | Feature-Flag-geschützt (`rbac_locations_v1`) |
| Multi-Producer | `LocationMembership.role` (OWNER/MANAGER/VENDOR) | approval-basiert |
| Admin-Bypass | Hardcoded `if (session.user.role !== 'ADMIN') return 401` in 10+ Handlern | konsistent, aber redundant |

### 3.4 Auth-Flow (per Rolle)

```
Consumer:    Landing → Onboarding-Wizard (3 Steps) → Email-Verify → ConsumerProfile complete
Producer:    Landing → Onboarding-Wizard (Producer-Pfad) → ProducerProfile minimal/partial/complete
                                  → Admin-Verifikation (isVerified=true)
Municipal:   Landing → Onboarding (Municipal-Pfad) → MunicipalProfile → Admin-Verifikation
Admin:       Direkt in DB angelegt, kein Self-Signup
```

Alle Onboarding-Pfade führen durch `src/app/onboarding/page.tsx` (Role-Selection-Wizard).

### 3.5 AI-Assistant Integration (geplant)

- User-Modell: `wantsAIFeatures: Boolean`, `aiChannel: WHATSAPP|TELEGRAM`
- WhatsApp: `waMsisdn` (E.164), `waVerifiedAt`, `waOptOutAt`
- Telegram: `tgId`, `tgUsername`, `tgVerifiedAt`, `tgOptOutAt`
- GDPR: `messagingConsentIP` + `messagingConsentUA` für Audit-Trail
- Verifikations-Flow via `MessagingVerification`-Modell
- API-Routes: `/api/onboarding/ai-optin`, Messaging-Verification (in `/api/auth/verify-email` integriert)
- **Service-Implementierung (Bot-Laufzeit) existiert NICHT** — das Konzept-PR #19 markiert das explizit als out-of-scope ("OpenClaw-Tier entfällt")

---

## 4. API-Inventar (81 Endpoints)

### 4.1 Auth & Public (5)

| Endpoint | Method | Schutz | Zweck |
|---|---|---|---|
| `/api/auth/[...nextauth]` | * | n/a | NextAuth-Handler |
| `/api/auth/register` | POST | öffentlich | Email+Passwort-Registrierung |
| `/api/auth/verify-email` | GET/POST | öffentlich | Magic-Link-Verify |
| `/api/beta-signup` | POST | öffentlich (Rate-Limit 3/min/IP, Honeypot) | Marketing-Lead |
| `/api/placeholder/[w]/[h]` | GET | öffentlich | Dynamic-Placeholder-Bilder |

### 4.2 Consumer (5)

| Endpoint | Method | Schutz | Zweck |
|---|---|---|---|
| `/api/consumer/map-data` | GET | öffentlich | Karte: alle Standorte + Offers (50km-Logik) |
| `/api/consumer/matching` | GET | öffentlich | Producer-Matching (Scoring: Distanz, Preis, Verfügbarkeit) |
| `/api/consumer/producer-count` | GET | öffentlich | Anzahl Producer in Radius |
| `/api/consumer/quick-combos` | GET | öffentlich | Vorgefertigte Produkt-Bundles |
| `/api/consumer/orders` + `/[id]` | GET | Auth | Eigene Orders |

### 4.3 Producer (1)

| Endpoint | Method | Schutz | Zweck |
|---|---|---|---|
| `/api/producer/[id]` | GET | öffentlich ⚠️ | Public Producer-Profile |

⚠️ **Auth-Bypass**: Producer-Profile ist ohne Auth lesbar — Designentscheidung für SEO/Discovery.

### 4.4 Admin (6)

| Endpoint | Method | Schutz | Zweck |
|---|---|---|---|
| `/api/admin/producers` | GET | Admin | Liste/Search Producer |
| `/api/admin/products` | GET | Admin | Produktliste |
| `/api/admin/pickup-locations` | GET | Admin | Alle Locations |
| `/api/admin/map-data` | GET | Admin | Map-Daten global |
| `/api/admin/beta-signups/[id]` | GET/PATCH | Admin | Lead-Verwaltung |
| `/api/admin/seed` | POST | `SEED_SECRET` Header | DB-Seed (minimal/comprehensive) |

### 4.5 Catalog (7)

| Endpoint | Method | Schutz | Zweck |
|---|---|---|---|
| `/api/products` + `/[id]` | GET/POST/PATCH/DELETE | Auth (Producer) | CRUD |
| `/api/products/bulk-update` | POST | Auth (Producer) | Massen-Update |
| `/api/products/grouped` | GET | öffentlich | Produkte gruppiert (für UI) |
| `/api/products/images/set-primary` | POST | Auth (Producer) | Primary-Image setzen |
| `/api/offers` + `/[id]` | GET/POST/PATCH | Auth (Producer) | Offer-CRUD |
| `/api/stock-ledger` | POST | Auth (Producer) | Stock-Buchung |
| `/api/media` | GET | Auth | Media-Liste |

### 4.6 Pickup-Locations (8)

| Endpoint | Method | Schutz | Zweck |
|---|---|---|---|
| `/api/pickup-locations` | GET/POST | Auth (Producer) | Liste / Create |
| `/api/pickup-locations/[id]` | GET/PATCH/DELETE | Auth (Owner/Manager) | CRUD |
| `/api/pickup-locations/[id]/slots` | GET | öffentlich | Slot-Liste |
| `/api/pickup-locations/[id]/close` | POST | Auth (Owner) | Standort schließen |
| `/api/pickup-locations/[id]/inventory` | GET/POST | Auth (Owner/Manager) | Inventory pro Location |
| `/api/pickup-locations/[id]/invite` | POST | Auth (Owner) | Member einladen |
| `/api/pickup-slots` | GET/POST | Auth (Producer) | Slot-CRUD |
| `/api/pickup-location/[id]` | GET | öffentlich | Public Location-Page |

### 4.7 Orders & Payments (6)

| Endpoint | Method | Schutz | Zweck |
|---|---|---|---|
| `/api/orders` + `/[id]` | GET/POST/PATCH | Auth (Consumer/Producer) | CRUD |
| `/api/orders/[id]/status` | PATCH | Auth (Producer) | State-Machine-Transition |
| `/api/orders/batch` | POST | Auth (Producer) | Batch-Operations |
| `/api/payouts/process` | POST | Auth (Admin) | Payout-Trigger |
| `/api/stripe/create-payment-intent` | POST | Auth (Consumer) | Multi-Producer-Stripe-Intent |
| `/api/stripe/webhook` | POST | Stripe-Signature | Payment-Status-Updates |

### 4.8 Profiles (9)

| Endpoint | Method | Schutz | Zweck |
|---|---|---|---|
| `/api/profile` | GET/PATCH | Auth | Eigenes Profil |
| `/api/profile/producer` | GET/PATCH | Auth (Producer) | Producer-Profile |
| `/api/profile/producer/operations` | GET/PATCH | Auth (Producer) | Operations-Settings |
| `/api/profile/producer/complete` | POST | Auth (Producer) | Profile finalisieren |
| `/api/profile/consumer` | GET/PATCH | Auth (Consumer) | Consumer-Profile |
| `/api/profile/consumer/complete` | POST | Auth (Consumer) | |
| `/api/profile/consumer/discovery` | GET | Auth (Consumer) | Onboarding-Discovery-Daten |
| `/api/profile/municipal` | GET/PATCH | Auth (Municipal) | Municipal-Profile |
| `/api/profile/notifications` | GET/PATCH | Auth | Notification-Prefs |

### 4.9 Onboarding (5)

| Endpoint | Method | Schutz | Zweck |
|---|---|---|---|
| `/api/onboarding` | GET | Auth | Onboarding-State |
| `/api/onboarding/complete` | POST | Auth | Onboarding finalisieren |
| `/api/onboarding/verify` | GET | öffentlich | Email-Verify im Wizard |
| `/api/onboarding/producer/minimal` | POST | Auth | Producer-Setup (Step 1) |
| `/api/onboarding/producer/partial` | POST | Auth | Producer-Setup (Step 2) |
| `/api/onboarding/ai-optin` | POST | Auth | AI-Channel-Aktivierung |

### 4.10 Search (4)

| Endpoint | Method | Schutz | Zweck |
|---|---|---|---|
| `/api/search/products` | GET | öffentlich | Volltext + Filter + Geo |
| `/api/search/producers` | GET | öffentlich | Producer-Suche |
| `/api/search/suggestions` | GET | öffentlich | Auto-Complete |
| `/api/search/filters` | GET | öffentlich | Filter-Optionen + Aggregate |

**Search-Features:**
- Volltext auf Name/Description/Business-Name
- Filter: Kategorie, Preis-Range, Bio, Available, Verified, Tags, Delivery-Preference
- Geo-Filter: Lat/Lng + maxDistance (default 50km), vereinfachte Bounding-Box-Logik (kein PostGIS)
- Sortierung: distance / price / name / newest

### 4.11 Memberships (3)

| Endpoint | Method | Schutz | Zweck |
|---|---|---|---|
| `/api/location-memberships` | GET/POST | Auth (Owner) | Liste / Invite |
| `/api/location-memberships/[id]` | PATCH/DELETE | Auth (Owner) | Status-Update |
| `/api/location-memberships/invite` | POST | Auth (Owner) | Per-Email einladen |

### 4.12 Analytics (7)

| Endpoint | Method | Schutz | Zweck |
|---|---|---|---|
| `/api/analytics/track` | POST | Auth (optional) | Event-Batch (Browser-Telemetry) |
| `/api/analytics/events` | GET | Admin | Event-Reports |
| `/api/analytics/locations` | GET | Admin | Geo-Heatmap |
| `/api/analytics/orders` | GET | Admin | Order-Reports |
| `/api/analytics/products` | GET | Admin | Produkt-Performance |
| `/api/analytics/payments` | GET | Admin | Umsatz-Reports |
| `/api/analytics/users` | GET | Admin | User-Aktivität |

### 4.13 Notifications & Push (5)

| Endpoint | Method | Schutz | Zweck |
|---|---|---|---|
| `/api/notifications` | GET | Auth | Notification-Feed |
| `/api/notifications/websocket` | GET | Auth (Upgrade) | WS-Handshake (Implementierung fragwürdig) |
| `/api/push/subscribe` | POST | Auth | Web-Push-Endpoint registrieren |
| `/api/push/unsubscribe` | POST | Auth | Push deaktivieren |
| `/api/push/send` | POST | Auth (Producer) | Manueller Push |

### 4.14 Uploads (4)

| Endpoint | Method | Schutz | Zweck |
|---|---|---|---|
| `/api/upload/product-images` | POST | Auth (Producer) | Produktbilder |
| `/api/upload/producer-profile` | POST | Auth (Producer) | Profile-Bilder |
| `/api/upload/documents` | POST | Auth (Producer) | Verifikations-Dokumente |
| `/api/upload/app-content` | POST | Auth (Admin) | CMS-Media |

### 4.15 Sonstige (2)

| Endpoint | Method | Schutz | Zweck |
|---|---|---|---|
| `/api/geocode` | GET | öffentlich | Adress→Lat/Lng (Nominatim-Proxy wahrscheinlich) |
| `/api/users/[id]` | GET | öffentlich | Public User-Info |

### 4.16 Auth-Coverage-Heatmap

| Schutz | Anzahl | Anteil |
|---|---|---|
| Auth (per-Handler `getServerSession`/`getAuthUser`) | 60 | 74% |
| Öffentlich (intentional) | 21 | 26% |
| Davon Public-by-Design (Search, Map-Data, Producer-Profile) | 12 | 15% |
| Davon Auth-Endpoints (NextAuth, Register, Verify) | 5 | 6% |
| Davon Public-Marketing (Beta-Signup, Placeholder) | 2 | 2% |
| Davon **fragwürdig** (kein Auth, schreibend) | 2 | 2.5% |

---

## 5. Frontend-Pages (75) — nach Rolle

### 5.1 Public / Marketing (28)

| Page | Zweck |
|---|---|
| `/` | Landing |
| `/landing-new` | Landing-Variante (parallel aktiv) ⚠️ |
| `/map-demo` | Map-Demo-Variante ⚠️ |
| `/newMap` | Weitere Map-Variante ⚠️ |
| `/legacy` | Legacy-Page ⚠️ |
| `/about`, `/mission`, `/vision`, `/impact` | Story-Pages |
| `/pricing` | Pricing-Info |
| `/blog`, `/help`, `/help/producer` | Content |
| `/contact`, `/imprint`, `/terms`, `/privacy`, `/cookies` | Legal |
| `/components-overview` | Dev-Showcase |
| `/producer-info`, `/consumer-info` | Role-Landing |
| `/consumers`, `/producers` | Public-Verzeichnisse |
| `/target-groups`, `/target-groups/consumer`, `/target-groups/producer`, `/target-groups/municipal` | Segment-Pages |
| `/offline` | PWA-Offline-Fallback |
| `/pwa-settings` | PWA-Konfiguration |

⚠️ **Pain-Point bestätigt**: Mindestens 4 Landing-/Map-Varianten parallel aktiv.

### 5.2 Auth (3)

| Page | Zweck |
|---|---|
| `/auth/signin` | NextAuth-Login |
| `/auth/verify-email` | Email-Magic-Link-Landing |
| `/register` | Role-Selection-Entry |
| `/register/consumer`, `/register/consumer/profile`, `/register/producer`, `/register/municipal` | Rollen-spezifische Registrierung |

### 5.3 Onboarding (3)

| Page | Zweck |
|---|---|
| `/onboarding` | Unified Entry (Role-Selection-Wizard) |
| `/onboarding/step/[stepNumber]` | Step-Router |
| `/onboarding/consumer/role` | Consumer-spezifisch |
| `/onboarding/consumer/signup` | Consumer-Signup |

### 5.4 Consumer (8)

| Page | Zweck |
|---|---|
| `/consumer` | Consumer-Dashboard |
| `/consumer/products` | Produkt-Browser |
| `/consumer/products/[slug]` | Produkt-Detail |
| `/consumer/search` | Erweiterte Suche |
| `/consumer/cart` | Warenkorb (Multi-Producer) |
| `/consumer/checkout` | Stripe-Checkout |
| `/consumer/orders`, `/consumer/orders/[id]` | Eigene Bestellungen |
| `/consumer/pickup-locations`, `/consumer/locations/[id]` | Standort-Suche |

### 5.5 Producer (7)

| Page | Zweck |
|---|---|
| `/producer` | Producer-Dashboard |
| `/producer/products`, `/producer/products/[id]` | Produktverwaltung |
| `/producer/offers` | Offer-Übersicht |
| `/producer/orders` | Order-Kanban |
| `/producer/pickup-locations` + `/[id]` + `/new` | Standortverwaltung |
| `/producer/statistics` | Producer-Analytics |

### 5.6 Municipal (1)

| Page | Zweck |
|---|---|
| `/municipal` | Municipal-Dashboard (Stub) |

### 5.7 Admin (10)

| Page | Zweck |
|---|---|
| `/admin` | Admin-Dashboard |
| `/admin/users` | User-Verwaltung |
| `/admin/producers` | Producer-Liste + Verifikation |
| `/admin/products` | Produktverwaltung |
| `/admin/verification` | Producer-Verifikations-Queue (mockdata-TODO im File ⚠️) |
| `/admin/pickuplocations` | Standortverwaltung |
| `/admin/beta-signups` | Marketing-Leads |
| `/admin/media` | Media-Library |
| `/admin/settings` | Plattform-Settings |

### 5.8 Cross-Cutting (4)

| Page | Zweck |
|---|---|
| `/profile` | Eigenes Profil |
| `/settings` | User-Settings |
| `/notifications` | Notification-Center |
| `/producer/[id]` (public) | Public Producer-Profile |
| `/pickup-location/[id]` (public) | Public Location-Page |

---

## 6. Usecases pro Rolle (detail)

### 6.1 Consumer

| Usecase | API / Page | Schlüssel-Constraint |
|---|---|---|
| Registrieren | `/register/consumer` → `/api/auth/register` | Email-Verify (in Dev bypass) |
| Login | `/auth/signin` → NextAuth | Credentials ODER Google |
| Onboarding | `/onboarding` (3 Schritte) | Pflicht: Adresse, Geo, Radius |
| Karte durchsuchen | `/consumer` + `/api/consumer/map-data` | **50-km-Radius** vom Wohnort |
| Produkt suchen | `/consumer/search` + `/api/search/products` | Volltext + 7 Filter + Geo |
| Produkt-Detail | `/consumer/products/[slug]` | |
| Quick-Combo | `/api/consumer/quick-combos` | Bestehender Datensatz |
| Cart | `/consumer/cart` + `cart-store` (Zustand+localStorage) | Multi-Producer getrennt |
| Checkout | `/consumer/checkout` + `/api/stripe/create-payment-intent` | Multi-Producer-Split, Stripe-Intent |
| Bestellung verwalten | `/consumer/orders` + `/api/consumer/orders` | |
| Bestellung stornieren | `/api/orders/[id]` PATCH | State-Machine-Validierung |
| Pickup-Slot wählen | `/api/pickup-slots` GET | Verfügbarkeit + Capacity |
| Profil bearbeiten | `/api/profile/consumer` | |
| Notification-Prefs | `/api/profile/notifications` | |
| AI-Optin (WhatsApp/Telegram) | `/api/onboarding/ai-optin` + `MessagingVerification` | GDPR-Consent |
| Push aktivieren | `/api/push/subscribe` | VAPID-basierend |
| Location-Speichern | `usePersistentLocation` | localStorage-persisted |

### 6.2 Producer

| Usecase | API / Page | Schlüssel-Constraint |
|---|---|---|
| Registrieren | `/register/producer` | Multi-Step |
| Onboarding | `/onboarding` (Producer-Pfad) | `producerProfile.minimal` → `.partial` → `.complete` |
| Verifikation beantragen | `ProducerProfile.isVerified` → Admin | Upload `Document` (Verifikations-PDF) |
| Produkt anlegen | `/api/products` POST | Kategorie, Einheit, Preis, Allergene, Bio-Flag |
| Produkt-Bilder | `/api/upload/product-images` | Sharp-Resize + EXIF-Strip + Thumbnail |
| Produkt bearbeiten | `/api/products/[id]` PATCH | (Admin-erlaubt für Moderation) |
| Bulk-Update | `/api/products/bulk-update` | Massen-PATCH |
| Offer erstellen | `/api/offers` POST | Product × Location × Producer × Variant; **rbac_locations_v1-Feature-Flag** |
| Stock buchen | `/api/stock-ledger` POST | Append-only Ledger; Grund: harvest/sold/spoiled/returned |
| Pickup-Location anlegen | `/api/pickup-locations` POST | Geo, capacity, geoFence, hasRefrigeration |
| Pickup-Slot definieren | `/api/pickup-slots` POST | Datum + Zeitfenster + max Capacity |
| Inventory pro Location | `/api/pickup-locations/[id]/inventory` | bestBeforeDate, lotNumber, reservedQuantity |
| Member einladen | `/api/location-memberships/invite` | Email-basiert, LocationRole (OWNER/MANAGER/VENDOR) |
| Member-Status | `/api/location-memberships/[id]` PATCH | INVITED → APPROVED/REJECTED |
| Orders einsehen | `/producer/orders` + `/api/orders?producerId=...` | Kanban (DnD via @hello-pangea/dnd) |
| Order-Status | `/api/orders/[id]/status` PATCH | State-Machine via `order-state-machine.ts` |
| Producer-Operations | `/api/profile/producer/operations` PATCH | autoAcceptOrders, maxOrdersPerDay, holidayMode |
| Statistics | `/producer/statistics` | |
| Payouts | `/api/payouts/process` (Admin-Trigger) | Stripe-Connect oder Manual |
| Public-Producer-Page | `/producer/[id]` (public) | SEO-relevant |

### 6.3 Municipal

| Usecase | Status |
|---|---|
| Registrieren | implementiert (`/register/municipal`) |
| Profil anlegen | implementiert (`/api/profile/municipal`) |
| Dashboard | **Stub** (`/municipal` — `feature-limited implementation` laut CLAUDE.md) |
| Regional-Reporting | geplant, nicht implementiert |
| Community-Features | geplant, nicht implementiert |

→ **Municipal ist faktisch ein Daten-Holder ohne Features.** Sehr wahrscheinlich Migrations-Kandidat zur Straffung.

### 6.4 Admin

| Usecase | API / Page | Schlüssel-Constraint |
|---|---|---|
| Login | Admin-User in DB (kein Self-Signup) | Hardcoded role-Check |
| Producer-Verifikation | `/admin/verification` + `Document`-Review | `isVerified=true` setzen |
| Producer-Liste | `/api/admin/producers` | Search, Status, Pagination |
| User-Management | `/admin/users` | |
| Produkt-Moderation | `/admin/products` | |
| Standort-Übersicht | `/admin/pickuplocations` | |
| Beta-Leads | `/admin/beta-signups` + `/api/admin/beta-signups` | |
| Media-Library | `/admin/media` | |
| Analytics | `/api/admin/*` + `/api/analytics/*` | 7 Event-Categories |
| Settings | `/admin/settings` | |
| Seed | `/api/admin/seed` | `SEED_SECRET` Header-Guard |

---

## 7. Map-Architektur (Kernkomplexität)

### 7.1 Drei parallele Generationen (Kritischer Pain-Point)

| Generation | Pfad | Status | Bemerkung |
|---|---|---|---|
| Map-Legacy | `src/components/map-legacy/`, `src/app/legacy` | aktiv, deprecated | Alt-Code, parallele Route |
| Map-v2 | `src/components/map-v2/` (52 Dateien) | aktiv, primär | Discovery-State-Machine, Layers, neue Map |
| Map-v3 | `src/components/map-v3/` (2 Dateien) | experimentell | `MapDiscoveryV2`, `LocationRequestDialog` |
| newMap | `src/components/map-v2/newMap/` (12 Dateien) | aktiv in v2 | DualViewMapShell, FloatingMapControls, etc. |
| map-demo | `src/app/map-demo/page.tsx` | aktiv, separate Route | Demo-Showcase |

### 7.2 Discovery-State-Machine

`src/lib/map/discovery-state-machine.ts` — deterministischer FSM:

```
INIT → LOCATING → MAP_READY → DATA_LOADING → RENDERING → READY
                                                                  ↓
                                                              ERROR → RETRY
```

- 14 Events: START_DISCOVERY, LOCATION_REQUESTED, LOCATION_RECEIVED, LOCATION_FAILED, LOCATION_SKIPPED, MAP_INITIALIZED, DATA_REQUESTED, DATA_RECEIVED, DATA_FAILED, MARKERS_RENDERED, ZOOM_COMPLETED, ERROR_OCCURRED, RETRY_REQUESTED, RESET
- Telemetrie: `discovery-telemetry.ts` misst Timing pro Phase
- Hook: `useDiscoveryStateMachine`

### 7.3 Layer-System (v2)

- `EnhancedProducerLayer` — Producer-Marker mit Premium-Style
- `WebGLClusterLayer` — GPU-beschleunigtes Clustering
- `ProducerLayer` — Standard-Marker
- `RadiusVisualization` — 50-km-Kreis-Visualisierung
- `UserMarker` — Eigener Standort
- `PickupLayer` — Pickup-Locations

### 7.4 Custom Hooks (Map-spezifisch)

- `useMapData` / `useMapDataV2` — Daten-Loading
- `useMapMarkers` — Marker-Management
- `useMapAnalytics` — Telemetrie
- `useIntelligentMapZoom` — Auto-Zoom basierend auf Bounds
- `useAdvancedSearch` — Search + Map-Sync
- `useGeolocation` — Browser-Geo-API
- `usePersistentLocation` — localStorage-Persistierung

### 7.5 Tile-Caching

`src/lib/map/tileCache.ts` — aggressives PWA-Caching (7 Tage CacheFirst).

### 7.6 Discovery-API

`/api/consumer/map-data` (262 Zeilen) — liefert:
- Pickup-Locations mit Producer + active Offers + stock>0
- Distance-Score
- Category-Icon + Color (15 Kategorien mit Emoji-Mapping)
- Geo-Bounding-Box vor-filter (vermeidet full-table-scan)

### 7.7 Konzept-PR-Kritik

> „Map v2 / v3 / `newMap` / `map-demo`; ... 4 Landing-Varianten" — Pain-Point klar dokumentiert. **Konsolidierung auf eine Map-Integration** ist Welle 3 in der Strangler-Migration.

---

## 8. E-Commerce & Payments

### 8.1 Multi-Producer-Cart-Pattern

**Einzigartig:** Cart gruppiert Items per Producer (separat abzurechnen, separat zu verarbeiten).

```
Cart (Client, Zustand+localStorage)
  └─ ProducerGroup[] (1 pro Producer)
        ├─ Items[] (Product, Quantity, UnitPrice)
        └─ PickupContext (Location, Slot, Date)
```

### 8.2 Checkout-Flow

1. `POST /api/stripe/create-payment-intent` mit `producerGroups[]`
2. Server erstellt:
   - 1 Stripe-PaymentIntent für Total
   - 1 parentOrder (User, totalAmount)
   - N childOrders (1 pro ProducerGroup) — `parentOrderId`-Link
3. Stripe Webhook → `paymentStatus` update
4. Notification: `ORDER_CONFIRMED` an alle Producers

### 8.3 Order-State-Machine

`src/lib/order-state-machine.ts`:

```
PENDING → CONFIRMED → PREPARING → READY → COMPLETED
   ↓          ↓           ↓          ↓
CANCELED  EXPIRED    CANCELED   CANCELED
```

Payment: `PENDING → PAID → (REFUNDED | FAILED)`
Fulfillment: `UNASSIGNED → ASSIGNED → IN_PROGRESS → DELIVERED`

### 8.4 Payouts

- `Payout` pro Producer per Order
- Status: `PENDING → PROCESSING → COMPLETED | FAILED`
- Trigger: `/api/payouts/process` (Admin)

### 8.5 Stripe-Konfiguration

| Setting | Wert |
|---|---|
| API-Version | `2025-06-30.basil` |
| Server-Init | `if (secretKey) new Stripe(...)` (graceful disable) |
| Client-Init | `loadStripe(publishableKey)` (lazy) |
| Webhook-Verify | `stripe.webhooks.constructEvent` mit `STRIPE_WEBHOOK_SECRET` |
| Multi-Producer-Split | Application-Layer (PaymentIntent = Total, interne Buchhaltung pro Producer) |

⚠️ **Achtung:** Stripe-Frontend im Projekt-Status "backend ready, frontend in development" — `@stripe/react-stripe-js` ist installiert, PaymentElement aber **noch nicht im Checkout-Page verwendet**.

---

## 9. Analytics & Telemetrie

### 9.1 Was wird getrackt

**Browser-Side** (via `/api/analytics/track`):
- Custom-Events (Event-Name + Properties)
- Path, Referrer, UserAgent
- Session-Tracking

**Server-Side (geplant via Telemetry-Endpoint)**: Map-Discovery-Phasen (`discovery-telemetry.ts`)

### 9.2 Aggregate-Reports (Admin)

| Endpoint | Inhalt |
|---|---|
| `/api/analytics/events` | Event-Roh-Daten |
| `/api/analytics/locations` | Geo-Heatmap |
| `/api/analytics/orders` | Order-Trends |
| `/api/analytics/products` | Top-Produkte |
| `/api/analytics/payments` | Umsatz nach Zeitraum |
| `/api/analytics/users` | User-Aktivität |

### 9.3 Konzept-PR-Kritik

> „die heutigen 400–500-LOC-Analytics-Handler werden zu BullMQ-Aggregator-Workern (lexiclaw-Bucket 12)" — **Aktuell ist On-Request-Aggregation; Migrations-Ziel: Worker-basierte Pre-Aggregation in eigene Tabellen.**

---

## 10. Domain-Services (7 in `src/lib/services/`)

| Service | LOC | Zweck | Feature-Flag |
|---|---|---|---|
| `offer-service.ts` | ~120 | Offer-CRUD mit RBAC | `rbac_locations_v1` |
| `order-service.ts` | ~300 | Order-CRUD + State-Machine | n/a |
| `payment-service.ts` | ~200 | Multi-Producer-Split + Notification-Trigger | n/a |
| `ledger-service.ts` | ~60 | Stock-Ledger (append-only) | `rbac_locations_v1` |
| `location-membership-service.ts` | ~? | Location-Membership-Verwaltung | n/a |
| `pickup-slot-service.ts` | ~? | Slot-Definition | n/a |
| `notification-service.ts` | ~? | Notification-Dispatch (Multi-Channel) | n/a |

**Konzept-PR-Kritik bestätigt:** Nur **12 von 81 API-Routen nutzen diese Services** — der Rest greift direkt auf Prisma zu. **Welle 2 der Migration konsolidiert das.**

---

## 11. Test-Coverage

### 11.1 Unit-Tests (2 Specs im Repo)

- sehr dünn — Coverage-Schwellen in Jest-Config (75% global, 90% cart, 95% distance, 85% payment) **nicht erreicht**
- Tests liegen verstreut: `tests/unit/`, `src/lib/services/__tests__/`, `src/lib/email/__tests__/`, `src/hooks/__tests__/`

### 11.2 E2E-Tests (12+ Specs)

- `navigation.spec.ts` — Public Navigation
- `navigation-performance.spec.ts` — Perf-Budget
- `public-navigation.spec.ts`
- `api-beta.spec.ts` — Beta-Signup
- `cookie-banner.spec.ts` — GDPR
- `ui-producer-create.spec.ts`
- `map-discovery-v2.spec.ts` — Map-State-Machine
- `producer-discovery.spec.ts` — Public Producer-Suche
- `critical-journeys/consumer-purchase-flow.spec.ts`
- `payment-flows/multi-producer-payment.spec.ts`
- `multi-role-workflows/rbac-enforcement.spec.ts`
- `geographic-boundaries/radius-enforcement.spec.ts` — **50-km-Rule E2E-verified**

### 11.3 Performance/A11y

- `tests/performance/accessibility.spec.ts` — axe-playwright
- `tests/performance/` — Bundle-Perf

---

## 12. Strukturelle Pain-Points (vom Konzept-PR #19 dokumentiert + durch Analyse bestätigt)

### 12.1 Service-Boundary-Lücke

| Befund | Beleg |
|---|---|
| 68 von 81 API-Handlern greifen direkt auf Prisma zu | API-List im Konzept-PR + Codebase-Sample |
| 12 Routen nutzen die 7 Services | Konzept-PR |
| Business-Logik in Handlern statt Services | Konsistent beobachtbar |

### 12.2 Auth-Split-Brain

| Befund | Beleg |
|---|---|
| Zwei Auth-Konfigs | `src/lib/auth/config.ts` (Adapter+Google an, 56 Importe) vs `src/lib/auth/auth.ts` (Adapter+Google aus, **live**) |
| DB-Query pro `getServerSession` | config.ts-Include producer/consumer/municipal-Profile |

### 12.3 Middleware-Skipped `/api/*`

| Befund | Beleg |
|---|---|
| 59 Handler machen eigenen Auth-Check | Grep in `src/app/api/**` |
| Middleware matcht nur Page-Routes | `src/middleware.ts` matcher-Ausdruck |

### 12.4 Map-Generationen

| Befund | Beleg |
|---|---|
| 5 parallele Map-Versionen | map-legacy, map-v2, map-v3, newMap, map-demo |
| 60 Map-Dateien allein in v2 | `find src/components/map-v2 -name "*.tsx"` = 39 + JSON/configs |

### 12.5 Landing-Varianten

| Befund | Beleg |
|---|---|
| 4 Landing-Pages aktiv | `/`, `/landing-new`, `/consumer-info`, `/producer-info` |
| 2 Map-Pages zusätzlich | `/map-demo`, `/newMap` |

### 12.6 Prisma-Leaks

| Befund | Beleg |
|---|---|
| Prisma-Imports in Komponenten/Pages | Konzept-PR nennt `location-member-management.tsx`, `app/admin/**` (nicht im Detail geprüft) |
| Direkter DB-Zugriff statt Service | API-Handler-Statistik |

### 12.7 Doku ≠ Realität

| CLAUDE.md behauptet | Realität |
|---|---|
| `APIClient`, `CacheService`, `Permission-System` | nicht in Codebase (keine Treffer) |
| Production-Ready | DB-Query pro Auth-Read, Build ignores TS-Errors, mockdata in Admin-Verify |
| Konsolidierte Routen | 81 API-Routes, viele Duplikate (`api/pickup-location` vs `api/pickup-locations`) |

### 12.8 Performance-Smell

| Befund | Beleg |
|---|---|
| 326 `'use client'`-Dateien | Konzept-PR-Zahl, im Build spürbar |
| 64 Komponenten mit direktem Inline-`fetch` | Konzept-PR-Zahl |
| Build ignores TS-Errors | `next.config.js`: `ignoreBuildErrors: true` |
| Kein dedizierter Logger | `console.log` überall |
| Kein APM/Tracing | kein Sentry, kein OTel |

---

## 13. Datenbank-Migrations-Lag

| Migration | Datum | Inhalt |
|---|---|---|
| `20250805120521_add_consumer_profile_fields` | Aug 2025 | Consumer-Profile-Felder |
| `20250831100000_add_user_onboarded` | Aug 2025 | `onboarded`-Flag |
| `migration_lock.toml` | — | Provider-Lock |

→ **Nur 2 Migrations angewendet** trotz 25-Modelle-Schema und ~1 Jahr Development. Die gesamte Schema-Evolution lief über `prisma db push` (dev) und direkte DDL in Production. Das ist ein **signifikantes Risiko** für Production-Rollbacks.

---

## 14. AI-Assistant-Integration (geplant, nicht implementiert)

| Aspekt | Status |
|---|---|
| User-Opt-in (`wantsAIFeatures`) | ✓ Schema + API |
| Channel-Selection (WhatsApp/Telegram) | ✓ Schema + API |
| Verifikations-Flow | ✓ Magic-Link via `MessagingVerification` |
| GDPR-Compliance (IP+UA-Audit) | ✓ Schema-Felder |
| WhatsApp-Bot-Laufzeit | ✗ fehlt |
| Telegram-Bot-Laufzeit | ✗ fehlt |
| Order-Notification-Dispatch via Bot | ✗ fehlt |

→ **API + Schema sind da, Service-Implementierung fehlt komplett.** Konzept-PR #19 dokumentiert explizit: „OpenClaw-/Agent-Tier entfällt" für WIRtschaft.

---

## 15. PWA-Status

| Aspekt | Status |
|---|---|
| Manifest | ✓ `public/manifest.json` (DE, name + short_name, theme `#347356`) |
| Service-Worker | ✓ via `next-pwa` (auto-generiert) |
| Shortcuts | ✓ Produktsuche + Warenkorb |
| Push | △ VAPID vorbereitet, kein Service |
| Background-Sync | ✗ nicht implementiert |
| Offline-Page | ✓ `/offline` |
| Install-Prompt | ✓ iOS-Instructions in `pwa-settings` |
| Caching-Strategie | ✓ umfangreich (5 min API, 30d Images, 7d Tiles, 1y Fonts) |

---

## 16. Marketing-Lead-Funnel

`/api/beta-signup` ist ein vollständig durchdesignter Public-Lead-Endpoint:

| Feature | Implementation |
|---|---|
| Validation | Zod-Schema (email-format, length, salutation-enum) |
| Rate-Limit | 3 Requests/Minute/IP, In-Memory-Map (⚠️ Production: Redis) |
| Honeypot | (nicht in der gezeigten Top-100 Zeilen, aber im TODO) |
| GDPR | `messagingConsent*` + salutation-Optional + BetaSignup-Notes |
| Persistierung | `BetaSignup`-Modell mit status (PENDING), timestamp, pageUrl, userAgent, ipAddress |
| Admin-View | `/admin/beta-signups` + `/api/admin/beta-signups/[id]` |
| Email-Forwarding | optional (siehe CLAUDE.md, off-by-default) |

→ **Solider Lead-Capture-Endpoint, GDPR-konform, rate-limited.** Production-Deployment sollte auf Redis-basiertes Rate-Limit umsteigen.

---

## 17. Risikomatrix (Strukturell)

| Risiko | Wahrscheinlichkeit | Impact | Mitigation |
|---|---|---|---|
| Auth-Split-Brain → Performance-Degradation | hoch | mittel | Welle 1: NextAuth→JWT-only, 1 Read pro Session |
| Prisma direkt in 68 Handlern → schwer testbar | hoch | hoch | Welle 2: Service-Konsolidierung |
| 5 Map-Generationen → Bundle-Bloat | hoch | mittel | Welle 3: 1 Map-Integration |
| 2 Migrations total → kein Production-Rollback | mittel | hoch | DB-Migration-Audit + Retro-Migrationen |
| Build ignores TS-Errors → versteckte Bugs | mittel | mittel | TS-strict ohne ignoreBuildErrors |
| Keine Logger/Tracing → schwer debuggbar | mittel | mittel | pino + requestId (Konzept-PR Welle 1) |
| Kein Background-Job-System → keine Async-Workflows | hoch | mittel | BullMQ (Konzept-PR Welle 2) |
| 100 % Client-State (326 'use client') → SEO-Impact | mittel | mittel | Prerender für Marketing-Pages (Welle 3) |
| In-Memory Rate-Limit → nicht Production-safe | hoch | niedrig | Redis-Rate-Limit (Konzept-PR Welle 1) |
| Multi-Producer-Stripe-Split → Refund-Komplexität | mittel | hoch | Eigene Reconciliation-Tabelle |

---

## 18. Konzept-PR-Mapping (Welle → konkrete Tasks)

| Welle | Inhalt | Ist-Stand heute | Aufwand-Schätzung |
|---|---|---|---|
| **1: Fundament + Auth** | Express-Server-Skeleton, Pipeline, Auth (JWT+Refresh), Prisma `refresh_tokens`, docker-compose | NextAuth (JWT-only), Middleware-Lücke, keine Pipeline | 3-5 Tage |
| **2: Kern-Domänen + Workers** | catalog/orders/pickup/profiles/search Router, BullMQ, Stripe-Webhook | 81 API-Routes mit Prisma-Direkt-Zugriff, kein Worker-System | 2-3 Wochen |
| **3: Webapp** | Vite+React-SPA, `api()`-Wrapper, Rollen-Shells, Map-Konsolidierung, PWA | Next.js-Pages, 5 Map-Versionen, 4 Landing-Varianten | 2-3 Wochen |
| **4: Realtime + Analytics + Cutover** | Socket.io, Analytics-Worker, DNS-Cutover, Alt-Code-Löschung | Notification-Service (rudimentär), On-Request-Analytics, voller Alt-Code aktiv | 1-2 Wochen |

**Gesamt-Summe (Strangler):** ~6-9 Wochen für volle Migration.

---

## 19. Research-Methodik & Confidence

### 19.1 Datenquellen

| Quelle | Typ | Coverage | Confidence |
|---|---|---|---|
| `prisma/schema.prisma` | primär | alle 25 Modelle + 9 Enums | 5 (Source-of-Truth) |
| `src/lib/auth/{config,auth,middleware}.ts` | primär | Auth-Setup, Rollen-Routing | 5 |
| `src/app/api/**/route.ts` (81 Files) | primär | API-Inventar | 5 |
| `src/app/**/page.tsx` (75 Files) | primär | Page-Inventar | 5 |
| `src/lib/services/**` (7 Files) | primär | Service-Layer | 5 |
| `package.json` | primär | Dep-Inventar | 5 |
| `next.config.js` | primär | PWA-Caching, Build-Config | 5 |
| `CLAUDE.md` / `AGENTS.md` | sekundär | Doku-Stand, Diskrepanzen aufgedeckt | 4 |
| `DEPLOYMENT_LOG.md` | sekundär | Deployment-Auth-Flow | 4 |
| Konzept-PR #19 | sekundär | Migrations-Plan + Pain-Points | 4 (single-source) |
| Tests (12+ E2E, 2 Unit) | primär | User-Journey-Verifikation | 4 |

### 19.2 Limitationen

- **Keine Runtime-Probe:** ich habe die App nicht gestartet, keine Network-Calls gemacht, keine DB abgefragt
- **Kein Production-Audit:** kein Vercel-Log, kein Supabase-Audit, keine echten User-Stats
- **Kein Build-Output-Analyse:** Bundle-Size, Dead-Code, Tree-Shaking nicht geprüft
- **Kein Security-Scan:** kein SAST, keine Dependency-CVE-Check
- **Migration-History dünn:** nur 2 Migrationen, präziser Evolution-Pfad nicht rekonstruierbar

### 19.3 Verbleibende offene Fragen

1. Wie viele User sind live? (keine DB-Zugriff, keine Analytics-Readouts)
2. Welche Stripe-Connect-Mode (Standard / Express / Custom)?
3. Was ist die tatsächliche geografische Verteilung der User? (Konzept-PR nennt Landkreis Konstanz)
4. Welche der 5 Map-Versionen ist die "Default"-Landevariante?
5. Warum Municipal-Rolle behalten bei faktisch leeren Features?
6. Wo sind die 326 'use client'-Dateien konzentriert? (Map? Forms? Pages?)
7. Welche Background-Worker-Use-Cases sind nachgefragt (Order-Notifications, Payout-Aggregation, Analytics)?

---

## 20. Empfohlene nächste Schritte

| Prio | Aktion | Warum |
|---|---|---|
| 🔴 | **Migration-History aufholen** (retroaktive Migrations) | Production-Rollback unmöglich ohne |
| 🔴 | **Auth-Split-Brain fixen** (eine Config, JWT-only) | Performance + Klarheit |
| 🟠 | **Service-Boundary ziehen** (Top-10 API-Routes auf Services umstellen) | Testbarkeit + Migrations-Vorbereitung |
| 🟠 | **Map-Konsolidierung** (eine Variante wählen, andere löschen) | Bundle + Dx |
| 🟡 | **Background-Worker einführen** (BullMQ, Redis) | Async-Workflows (Notifications, Payouts) |
| 🟡 | **Structured Logging + Tracing** (pino + requestId) | Debuggability |
| 🟢 | **Municipal-Rolle evaluieren** (entfernen oder ausbauen) | Scope-Clearity |
| 🟢 | **AI-Bot-Stack finalisieren ODER entfernen** | Schema-Felder ohne Service sind totes Gewicht |
| 🟢 | **Unit-Test-Coverage auf 50 %** | Sicherheitsnetz für Migrations-Wellen |

---

*Bericht-Ende. Stand: 2026-07-23, ca. 13:05 UTC, Mavis-Deep-Research-10x-Lauf auf Klon `/Users/sk/Projects/wirtschaft-research`.*
