# Welle 7 Plan 03: Phase C — Orders + Marketing + Analytics

> **Status:** Draft | **Aufwand:** 1 Tag

## Goal

Orders, OrderItems, Payouts, BetaSignups, ProducerOperationsSettings, Documents von 1.0 → 2.0.

## Scripts

- `phase-c-orders.ts`
- `phase-c-payouts.ts`
- `phase-c-marketing.ts`
- `phase-c-settings.ts`

## Pattern (Orders mit Multi-Producer-Self-Ref)

```typescript
async function migrateOrders() {
  // 1. Erst parent-Orders (kein parentOrderId)
  const { rows: parentOrders } = await db.execute(sql`
    SELECT * FROM public."Order" WHERE "parentOrderId" IS NULL
  `);

  for (const old of parentOrders) {
    const [newOrder] = await db.insert(orders).values({
      // ... alle Felder
      userId: translateUserId(old.userId),
      parentOrderId: null, // parent
      status: old.status,
      // ...
    }).returning({ id: orders.id });

    // 2. Child-Orders
    const { rows: children } = await db.execute(sql`
      SELECT * FROM public."Order" WHERE "parentOrderId" = ${old.id}
    `);
    for (const child of children) {
      const [newChild] = await db.insert(orders).values({
        // ... alle Felder
        userId: translateUserId(child.userId),
        parentOrderId: newOrder.id, // verweist auf neuen parent
        // ...
      }).returning({ id: orders.id });

      // OrderItems
      // ... pro child
    }
  }
}
```

## Definition of Done

- [ ] 4 Scripts (Orders, Payouts, Marketing, Settings)
- [ ] parent/child-Hierarchie korrekt
- [ ] ID-Translation vollständig
- [ ] Validation grün
- [ ] Tests grün
