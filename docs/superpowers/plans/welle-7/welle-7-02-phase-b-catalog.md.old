# Welle 7 Plan 02: Phase B — Producer + Catalog + Pickup

> **Status:** Draft | **Aufwand:** 2 Tage

## Goal

Producer-Profile, Products, Offers, Pickup-Locations, Memberships, Stock-Ledger von 1.0 → 2.0.

## Scripts

- `phase-b-producers.ts`
- `phase-b-products.ts`
- `phase-b-offers.ts`
- `phase-b-pickup.ts`
- `phase-b-memberships.ts`

## Pattern (Beispiel Producer)

```typescript
async function migrateProducers() {
  const { rows: oldProducers } = await db.execute(sql`
    SELECT * FROM public."ProducerProfile" WHERE "deletedAt" IS NULL
  `);

  await db.execute(sql`DELETE FROM wirtschaft2.id_translation WHERE entity_type = 'producer_profile'`);

  for (const old of oldProducers) {
    // 1. userId aus ID-Translation holen
    const { rows: [{ new_id: newUserId }] } = await db.execute(sql`
      SELECT new_id FROM wirtschaft2.id_translation
      WHERE entity_type = 'user' AND old_id = ${old.userId}
    `);
    if (!newUserId) {
      console.warn(`Producer ${old.id} hat keinen User-Mapping, skip`);
      continue;
    }

    // 2. Insert
    const [newProducer] = await db.insert(producerProfiles).values({
      userId: newUserId,
      businessName: old.businessName,
      description: old.description,
      address: old.address,
      // ... 50+ Felder
    }).returning({ id: producerProfiles.id });

    // 3. ID-Translation
    await db.execute(sql`
      INSERT INTO wirtschaft2.id_translation (entity_type, old_id, new_id)
      VALUES ('producer_profile', ${old.id}, ${newProducer.id})
    `);
  }
}
```

## Reihenfolge (Foreign-Key-Constraints!)

1. `producer_profiles` (FK → users)
2. `consumer_profiles` (FK → users)
3. `municipal_profiles` (FK → users)
4. `products` (FK → producer_profiles)
5. `product_images` (FK → products)
6. `pickup_locations` (FK → producer_profiles, users)
7. `pickup_slots` (FK → pickup_locations)
8. `pickup_location_stock` (FK → pickup_locations, products)
9. `location_memberships` (FK → pickup_locations, users)
10. `offers` (FK → products, pickup_locations, producer_profiles)
11. `stock_ledger` (FK → offers, users)

## Validation

Nach jedem Script:
```sql
SELECT
  (SELECT COUNT(*) FROM public."ProducerProfile" WHERE "deletedAt" IS NULL) AS old_count,
  (SELECT COUNT(*) FROM wirtschaft2.producer_profiles) AS new_count;
-- Expected: gleicher Count
```

## Definition of Done

- [ ] 6 Scripts (Producer, Consumer, Municipal, Products, Offers, Pickup)
- [ ] ID-Translation-Table vollständig
- [ ] Validation grün
- [ ] Tests grün
- [ ] All Quality-Gates PASSED
