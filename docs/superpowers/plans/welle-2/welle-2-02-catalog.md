# Welle 2 Plan 02: Modul catalog (Produkte + Offers + Stock)

> **Status:** Draft | **Repo:** wirtschaft-server | **Aufwand:** 3 Tage
> **Spec:** `docs/superpowers/specs/welle-2/README.md` (Modul 2)

## Goal

Vollständiges `catalog`-Modul: `productService`, `offerService`, `stockService`, `mediaService`. Schema für `products`, `product_images`, `offers`, `stock_ledger`. Routes `/api/catalog/*`.

## Architecture

```
src/modules/catalog/
├── productService.ts
├── offerService.ts
├── stockService.ts
├── mediaService.ts
├── errors.ts
└── __tests__/

src/db/
└── schema-catalog.ts (neu)
```

## Task 1: Schema + Migrationen

**Files:**
- Create: `src/db/schema-catalog.ts`
- Create: `migrations/0006_products.sql`
- Create: `migrations/0007_product_images.sql`
- Create: `migrations/0008_offers.sql`
- Create: `migrations/0009_stock_ledger.sql`

**Schema-Highlights (products):**
```typescript
export const products = pgTable('products', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  unit: varchar('unit', { length: 32 }).notNull(), // 'kg', 'liter', 'piece'
  quantity: integer('quantity').notNull().default(0),
  minQuantity: integer('min_quantity').notNull().default(0),
  maxQuantity: integer('max_quantity'),
  category: varchar('category', { length: 64 }).notNull(),
  isAvailable: boolean('is_available').notNull().default(true),
  producerId: bigint('producer_id', { mode: 'number' }).notNull().references(() => producerProfiles.id, { onDelete: 'cascade' }),
  // ... 30+ Felder (allergens, organicCert, storageTemp, SKU, taxRate, etc.)
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  producerIdx: index('idx_products_producer_id').on(t.producerId),
  categoryIdx: index('idx_products_category').on(t.category),
  skuIdx: uniqueIndex('idx_products_sku').on(t.sku),
  deletedAtIdx: index('idx_products_deleted_at').on(t.deletedAt),
}));
```

**TDD-Pattern (wie in Welle 2 Plan 01):**
- Test: Schema exportiert erwartete Felder (RED)
- Schema-Files schreiben (GREEN)
- Migrationen ausführen
- Test grün
- Commit

## Task 2: productService (CRUD + IDOR + Soft-Delete)

**Files:**
- Create: `src/modules/catalog/productService.ts`
- Create: `src/modules/catalog/__tests__/productService.test.ts`

**productService.ts (Skizze):**
```typescript
import { eq, and, isNull, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import { products, stockLedger, producerProfiles } from '../../db/schema-catalog';
import { schemaUser } from '../../db/schema-user';
import { whereActive } from '../../db/softDelete';
import { AppError } from '../../lib/error';
import { z } from 'zod';

export const CreateProductSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  price: z.number().positive(),
  unit: z.string().min(1).max(32),
  quantity: z.number().int().min(0).default(0),
  category: z.string().min(1).max(64),
  // ... weitere Felder
});

export const productService = {
  async listByProducer(producerProfileId: bigint, userId: string) {
    // Verify ownership: producer-profile.userId === userId
    const [profile] = await db.select().from(producerProfiles)
      .where(eq(producerProfiles.id, producerProfileId)).limit(1);
    if (!profile || String(profile.userId) !== userId) {
      throw new AppError(403, 'FORBIDDEN', 'Not your producer profile');
    }
    return db.select().from(products)
      .where(and(eq(products.producerId, producerProfileId), whereActive(products.deletedAt)));
  },

  async getById(id: bigint, userId: string) {
    // IDOR-safe: nur eigene Produkte sehen (oder public wenn nicht deleted)
    const [product] = await db.select().from(products)
      .where(and(eq(products.id, id), whereActive(products.deletedAt)))
      .limit(1);
    if (!product) throw new AppError(404, 'NOT_FOUND', 'Product not found');
    return product; // Public-Read OK, Updates nur durch Owner
  },

  async create(userId: string, input: z.infer<typeof CreateProductSchema>) {
    // Verify producer-profile ownership
    const [profile] = await db.select().from(producerProfiles)
      .where(eq(producerProfiles.userId, userId)).limit(1);
    if (!profile) throw new AppError(403, 'FORBIDDEN', 'Producer profile required');

    return db.transaction(async (tx) => {
      const [product] = await tx.insert(products).values({
        ...input,
        producerId: profile.id,
        price: String(input.price), // numeric als String
      }).returning();

      if (input.quantity > 0) {
        await tx.insert(stockLedger).values({
          offerId: product.id, // pseudo-offer, wird in offerService ersetzt
          delta: input.quantity,
          reason: 'create_initial',
          byUserId: userId,
        });
      }
      return product;
    });
  },

  async update(id: bigint, userId: string, patch: Partial<z.infer<typeof CreateProductSchema>>) {
    // IDOR: only own products
    const [product] = await db.select().from(products)
      .where(eq(products.id, id)).limit(1);
    if (!product) throw new AppError(404, 'NOT_FOUND', 'Product not found');
    const [profile] = await db.select().from(producerProfiles)
      .where(eq(producerProfiles.id, product.producerId)).limit(1);
    if (String(profile.userId) !== userId) {
      throw new AppError(403, 'FORBIDDEN', 'Not your product');
    }

    const [updated] = await db.update(products)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    return updated;
  },

  async softDelete(id: bigint, userId: string) {
    // Same ownership check as update
    const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
    if (!product) throw new AppError(404, 'NOT_FOUND', 'Product not found');
    const [profile] = await db.select().from(producerProfiles)
      .where(eq(producerProfiles.id, product.producerId)).limit(1);
    if (String(profile.userId) !== userId) {
      throw new AppError(403, 'FORBIDDEN', 'Not your product');
    }
    await db.update(products)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(products.id, id));
  },

  async bulkUpdate(ids: bigint[], userId: string, patch: ...) {
    // IDOR-safe: all IDs must belong to user
    const products = await db.select().from(productsTable)
      .where(inArray(productsTable.id, ids));
    const allOwned = products.every(p => {
      // Check ownership
    });
    if (!allOwned) throw new AppError(403, 'FORBIDDEN', 'Not all products yours');
    // ... apply update
  },
};
```

**Tests (Skizze):**
- productService.create: creates product + initial stock ledger entry
- productService.create: throws if no producer-profile
- productService.update: only own products (IDOR)
- productService.update: throws 403 on cross-user
- productService.softDelete: sets deletedAt
- productService.bulkUpdate: only own products
- Soft-deleted products not in listByProducer

## Task 3: offerService (Product×Location×Producer)

**Files:**
- Create: `src/modules/catalog/offerService.ts`
- Create: `src/modules/catalog/__tests__/offerService.test.ts`

**offerService.ts (Skizze):**
```typescript
export const offerService = {
  async create(userId: string, input: CreateOfferInput) {
    // 1. Verify product + location ownership
    // 2. Insert offer (Product×Location×Producer, unique)
    // 3. Optional: insert stock-ledger entry
  },

  async listForLocation(locationId: bigint) {
    return db.select().from(offers)
      .where(and(eq(offers.locationId, locationId), gt(offers.stock, 0)));
  },

  async updatePrice(offerId: bigint, userId: string, newPrice: number) {
    // IDOR-safe
  },
};
```

## Task 4: stockService (Append-Only Ledger)

**Files:**
- Create: `src/modules/catalog/stockService.ts`
- Create: `src/modules/catalog/__tests__/stockService.test.ts`

**stockService.ts (Skizze):**
```typescript
export const stockService = {
  async book(userId: string, offerId: bigint, delta: number, reason: string) {
    // 1. Verify offer ownership
    // 2. Transaction:
    //    a. Insert ledger entry
    //    b. Update offer.stock += delta
    //    c. Check: stock cannot go negative
    // 3. Return new balance
  },

  async getLedger(offerId: bigint, userId: string) {
    // IDOR-safe: only own offers
  },
};
```

**Tests:**
- book with positive delta: stock increases
- book with negative delta: stock decreases
- book with negative delta exceeding stock: throws CONFLICT
- ledger entries are append-only (no update/delete)
- IDOR: cross-user booking blocked

## Task 5: mediaService (Image-Upload-Integration)

**Files:**
- Create: `src/modules/catalog/mediaService.ts`
- Create: `src/modules/catalog/__tests__/mediaService.test.ts`

**mediaService.ts (Skizze):**
```typescript
import { validateAndProcessUpload } from '../../lib/upload';

export const mediaService = {
  async uploadProductImage(userId: string, productId: bigint, file: Buffer, filename: string) {
    // 1. Verify product ownership
    // 2. Process upload (magic-bytes + EXIF-strip + safe-filename)
    // 3. Upload to Supabase Storage (product-images bucket)
    // 4. Insert product_images record
  },

  async setPrimaryImage(userId: string, productId: bigint, imageId: bigint) {
    // 1. Verify product ownership
    // 2. Transaction: unset all primary flags, set this one
  },
};
```

## Task 6: Routes

**Files:**
- Create: `src/routes/catalog.ts`
- Create: `src/routes/__tests__/catalog.test.ts`

**routes/catalog.ts (Skizze):**
```typescript
import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validate';
import { productService, offerService, stockService, mediaService } from '../modules/catalog';
import { CreateProductSchema } from '../modules/catalog/productService';

const router = Router();

// Public Read
router.get('/products', (req, res, next) => 
  productService.searchPublic(req.query).then(r => res.json(r)).catch(next)
);

router.get('/products/:id', (req, res, next) =>
  productService.getById(BigInt(req.params.id), 'public').then(...).catch(next)
);

// Producer-only
router.post('/products', requireAuth(), requireRole('PRODUCER'),
  validateBody(CreateProductSchema),
  (req, res, next) =>
    productService.create(req.user.sub, req.body).then(p => res.status(201).json(p)).catch(next)
);

router.patch('/products/:id', requireAuth(), requireRole('PRODUCER'),
  validateBody(CreateProductSchema.partial()),
  (req, res, next) =>
    productService.update(BigInt(req.params.id), req.user.sub, req.body).then(...).catch(next)
);

router.delete('/products/:id', requireAuth(), requireRole('PRODUCER'),
  (req, res, next) =>
    productService.softDelete(BigInt(req.params.id), req.user.sub).then(...).catch(next)
);

// Bulk
router.post('/products/bulk-update', requireAuth(), requireRole('PRODUCER'),
  // ...
);

// Stock Ledger
router.post('/stock-ledger', requireAuth(), requireRole('PRODUCER'),
  validateBody(BookStockSchema),
  // ...
);

export default router;
```

## Definition of Done

- [ ] 4 Migrationen (0006-0009) angewendet
- [ ] 4 Services (product, offer, stock, media)
- [ ] Routes: `src/routes/catalog.ts` mit ~15 Endpoints
- [ ] Tests: ≥ 80% Coverage pro Service
- [ ] IDOR-Tests
- [ ] Zod-Validation für alle Bodies
- [ ] All Quality-Gates PASSED

## Verification

```bash
npm run db:push
npm test -- modules/catalog
# Manual: 
curl -X POST http://localhost:3001/api/catalog/products \
  -H "Authorization: Bearer <producer-token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Tomaten","price":3.50,"unit":"kg","quantity":10,"category":"Gemüse"}'
```
