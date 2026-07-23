# Welle 2 Spec: Domain-Module

> **Status:** Draft
> **Dauer:** 2 Wochen
> **Ziel:** Alle 8 Domain-Module (user, catalog, pickup, geo, order, marketing, notifications) sind implementiert mit Drizzle-Schema + Service + Routes.

## Voraussetzungen

- Welle 1 komplett (DB-Setup, Auth, API-Helpers)
- Auth-Routes funktionieren (Register, Login, Refresh, Me)
- 6 Schema-Dateien vorbereitet: `schema-user.ts`, `schema-catalog.ts`, `schema-pickup.ts`, `schema-order.ts`, `schema-marketing.ts`, `schema-notifications.ts`

## Scope

8 Module mit Drizzle-Schema + Service-Layer + Routes:

| # | Modul | Domain | Schema | Plan | Aufwand |
|---|---|---|---|---|---|
| 1 | **user** | Auth + Profile (alle Rollen) | `schema-user.ts` | `welle-2-01-user.md` | 3 Tage |
| 2 | **catalog** | Produkte + Offers + Stock | `schema-catalog.ts` | `welle-2-02-catalog.md` | 3 Tage |
| 3 | **pickup** | Locations + Slots + Inventory + Memberships | `schema-pickup.ts` | `welle-2-03-pickup.md` | 2 Tage |
| 4 | **geo** | Distance + Map-Data + Search | (kein Schema) | `welle-2-04-geo.md` | 1.5 Tage |
| 5 | **order** | Cart + Orders + State-Machine + Stripe + Payouts | `schema-order.ts` | `welle-2-05-order.md` | 4 Tage |
| 6 | **marketing** | Beta-Signup | `schema-marketing.ts` | `welle-2-06-marketing.md` | 1 Tag |
| 7 | **notifications** | Email + In-App | `schema-notifications.ts` | `welle-2-07-notifications.md` | 2 Tage |
| 8 | **routes** | Thin HTTP→Service-Mapping für alle Module | — | `welle-2-08-routes.md` | 1 Tag |

**Total: ~17 Tage, geplant: 14 Tage** (mit etwas Puffer)

## Architektur

Pro Modul (z.B. catalog):

```
src/modules/catalog/
├── productService.ts        # Business-Logik (DB-Calls, Validation, Transactions)
├── offerService.ts
├── stockService.ts
├── mediaService.ts
├── __tests__/
│   ├── productService.test.ts
│   ├── offerService.test.ts
│   ├── stockService.test.ts
│   └── mediaService.test.ts
└── errors.ts                 # CatalogError-Klassen
```

Routes (`src/routes/`):

```
src/routes/
├── catalog.ts                # POST /api/catalog/products, etc.
├── pickup.ts
├── geo.ts
├── order.ts
├── marketing.ts
└── notifications.ts
```

## Schema-Reihenfolge (für Migrations)

Foreign-Key-Constraints erfordern diese Reihenfolge:

1. `0001_users.sql` (Welle 1)
2. `0002_refresh_tokens.sql` (Welle 1)
3. `0003_producer_profiles.sql`
4. `0004_consumer_profiles.sql`
5. `0005_municipal_profiles.sql`
6. `0006_products.sql`
7. `0007_product_images.sql`
8. `0008_pickup_locations.sql`
9. `0009_pickup_slots.sql`
10. `0010_pickup_location_stock.sql`
11. `0011_location_memberships.sql`
12. `0012_offers.sql`
13. `0013_stock_ledger.sql`
14. `0014_orders.sql` (mit `parent_order_id` self-ref)
15. `0015_order_items.sql`
16. `0016_payouts.sql`
17. `0017_beta_signups.sql`
18. `0018_messaging_verifications.sql`
19. `0019_documents.sql`
20. `0020_producer_operations_settings.sql`
21. `0021_email_verification_tokens.sql`
22. `0022_id_translation.sql` (für 1.0→2.0-Migration)

## Definition of Done

- [ ] Alle 8 Module haben Service-Layer implementiert
- [ ] Alle 8 Module haben Routes (thin HTTP→Service-Mapping)
- [ ] Schema-Dateien: 6 Files (user, catalog, pickup, order, marketing, notifications)
- [ ] Migrationen: 22 SQL-Files
- [ ] Tests pro Service: ≥ 80% Coverage
- [ ] Routes-Tests (supertest): ≥ 75% Coverage
- [ ] Alle Routes haben `withAuth`/`requireRole` korrekt
- [ ] IDOR-Prevention: Alle DB-Queries haben `userId` in WHERE
- [ ] Zod-Validation für alle Request-Bodies
- [ ] Conventional Commits
- [ ] Quality-Gates alle PASSED

## Was NICHT in Welle 2

- ❌ Realtime (kommt in Welle 3)
- ❌ Worker (kommt in Welle 3)
- ❌ Webapp (kommt in Welle 4-5)
- ❌ Stripe-Webhook-Handler (kommt in Welle 3 Worker)
- ❌ Stripe-PaymentElement-Frontend (kommt in Welle 5)
- ❌ Map-Integration (kommt in Welle 5)
- ❌ Suche-UI (kommt in Welle 5)

## Pattern: Service-Modul

```typescript
// src/modules/catalog/productService.ts
import { eq, and, isNull } from 'drizzle-orm';
import { db } from '../../db/client';
import { products, type Product } from '../../db/schema-catalog';
import { whereActive } from '../../db/softDelete';
import { requireCanCreateProduct } from '../../lib/rbac/guards';
import { AppError } from '../../lib/error';

export const productService = {
  async listByProducer(userId: string, opts: { limit: number; offset: number }) {
    return db.select().from(products)
      .where(and(eq(products.producerId, userId), whereActive(products.deletedAt)))
      .limit(opts.limit).offset(opts.offset);
  },

  async getById(id: bigint, userId: string) {
    const [product] = await db.select().from(products)
      .where(and(eq(products.id, id), eq(products.producerId, userId), whereActive(products.deletedAt)))
      .limit(1);
    if (!product) throw new AppError(404, 'NOT_FOUND', 'Product not found');
    return product;
  },

  async create(userId: string, input: CreateProductInput) {
    await requireCanCreateProduct(userId);
    return db.transaction(async (tx) => {
      const [product] = await tx.insert(products).values({
        ...input,
        producerId: userId,
        // IDOR-safe: producerId ist immer der eingeloggte User
      }).returning();
      if (input.stock) {
        await tx.insert(stockLedger).values({
          offerId: product.id, // pseudo-offer für initial
          delta: input.stock,
          reason: 'create_initial',
          byUserId: userId,
        });
      }
      return product;
    });
  },

  async update(id: bigint, userId: string, patch: UpdateProductInput) {
    await requireCanUpdateProduct(userId, id);
    const [updated] = await db.update(products)
      .set({ ...patch, updatedAt: new Date() })
      .where(and(eq(products.id, id), eq(products.producerId, userId)))
      .returning();
    if (!updated) throw new AppError(404, 'NOT_FOUND', 'Product not found');
    return updated;
  },

  async softDelete(id: bigint, userId: string) {
    await requireCanUpdateProduct(userId, id);
    await db.update(products)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(products.id, id), eq(products.producerId, userId)));
  },
};
```

## Pläne

| Plan | Modul | Aufwand |
|---|---|---|
| `welle-2-01-user.md` | user | 3 Tage |
| `welle-2-02-catalog.md` | catalog | 3 Tage |
| `welle-2-03-pickup.md` | pickup | 2 Tage |
| `welle-2-04-geo.md` | geo | 1.5 Tage |
| `welle-2-05-order.md` | order | 4 Tage |
| `welle-2-06-marketing.md` | marketing | 1 Tag |
| `welle-2-07-notifications.md` | notifications | 2 Tage |
| `welle-2-08-routes.md` | routes (Aggregator) | 1 Tag |
