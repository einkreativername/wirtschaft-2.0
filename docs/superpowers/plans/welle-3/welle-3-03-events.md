# Welle 3 Plan 03: Realtime-Events in Service-Layer integrieren

> **Status:** Draft | **Repo:** wirtschaft-server | **Aufwand:** 1 Tag
> **Spec:** `docs/superpowers/specs/welle-3/README.md`

## Goal

In alle State-Changing-Operationen der Domain-Services `publishEvent()` einbauen, sodass Webapp Realtime-Updates bekommt.

## Architecture

Pro Service: nach jedem UPDATE/INSERT → `await publishEvent(type, payload)`.

## Task 1: orderService Events

**Modify:** `src/modules/order/orderService.ts`

```typescript
import { publishEvent } from '../../realtime/bridge';

export const orderService = {
  // ... existing methods

  async updateStatus(orderId: bigint, userId: string, event: TransitionEvent) {
    // ... existing transition logic
    const [updated] = await db.update(orders).set({ status: newStatus }).where(...).returning();
    await publishEvent('order:status-changed', {
      orderId: String(updated.id),
      status: newStatus,
      userId: String(updated.userId),
    });
    return updated;
  },

  async createMultiProducer(userId: string, input: CreateOrderInput) {
    // ... existing creation
    // After successful create, for each childOrder:
    await publishEvent('order:new', {
      orderId: String(childOrder.id),
      producerUserId: String(producer.userId),
    });
  },
};
```

## Task 2: stockService Events

**Modify:** `src/modules/catalog/stockService.ts`

```typescript
async book(userId: string, offerId: bigint, delta: number, reason: string) {
  // ... existing booking
  // After successful update:
  const [offer] = await db.select().from(offers).where(eq(offers.id, offerId)).limit(1);
  const [producer] = await db.select().from(producerProfiles).where(eq(producerProfiles.id, offer.producerId)).limit(1);
  await publishEvent('stock:changed', {
    offerId: String(offerId),
    newStock: newStock,
    producerUserId: String(producer.userId),
  });
  return { entry, balanceAfter: newStock };
}
```

## Task 3: slotService Events

**Modify:** `src/modules/pickup/slotService.ts`

```typescript
async incrementBookings(slotId: bigint) {
  const [updated] = await db.update(pickupSlots)
    .set({ currentBookings: sql`${pickupSlots.currentBookings} + 1` })
    .where(...)
    .returning();
  if (updated) {
    await publishEvent('slot:capacity-changed', {
      slotId: String(slotId),
      current: updated.currentBookings,
      max: updated.maxCapacity,
    });
  }
  return updated;
}
```

## Task 4: locationService Events

```typescript
async update(id: bigint, userId: string, patch: UpdateLocationInput) {
  // ... existing update
  if (patch.hours || patch.openingHours || patch.closedFrom) {
    await publishEvent('pickup:hours-changed', { locationId: String(id) });
  }
  return updated;
}
```

## Task 5: adminService Events

```typescript
async verifyProducer(adminId: string, producerId: bigint) {
  // ... existing verification
  // Get userId for socket
  const [profile] = await db.select().from(producerProfiles).where(eq(producerProfiles.id, producerId)).limit(1);
  await publishEvent('producer:verified', {
    producerId: String(producerId),
    userId: String(profile.userId),
  });
}
```

## Task 6: Tests

**Files:**
- Create: `src/modules/order/__tests__/orderService.events.test.ts`
- Create: `src/modules/catalog/__tests__/stockService.events.test.ts`

**Tests:**
- updateStatus: publishEvent called with correct payload
- book: publishEvent called after stock change
- IDOR-safe: only publish to own user

## Definition of Done

- [ ] Alle 7 Events in Service-Layer integriert
- [ ] publishEvent nutzt redisConnection aus Welle 1
- [ ] Tests: publishEvent-Mock verifiziert (Redis muss nicht real sein)
- [ ] All Quality-Gates PASSED
