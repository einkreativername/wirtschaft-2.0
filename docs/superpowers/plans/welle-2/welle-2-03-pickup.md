# Welle 2 Plan 03: Modul pickup (Locations + Slots + Inventory + Memberships)

> **Status:** Draft | **Repo:** wirtschaft-server | **Aufwand:** 2 Tage
> **Spec:** `docs/superpowers/specs/welle-2/README.md` (Modul 3)

## Goal

Vollständiges `pickup`-Modul: Standorte, Slots, Inventory, Memberships.

## Architecture

```
src/modules/pickup/
├── locationService.ts
├── slotService.ts
├── inventoryService.ts
├── membershipService.ts
├── errors.ts
└── __tests__/
```

## Task 1: Schema + Migrationen

**Files:**
- Create: `src/db/schema-pickup.ts`
- Create: `migrations/0010_pickup_locations.sql`
- Create: `migrations/0011_pickup_slots.sql`
- Create: `migrations/0012_pickup_location_stock.sql`
- Create: `migrations/0013_location_memberships.sql`

**Schema-Highlights (pickup_locations):**
```typescript
export const pickupLocations = pgTable('pickup_locations', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  address: text('address').notNull(),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  description: text('description'),
  isActive: boolean('is_active').notNull().default(true),
  producerId: bigint('producer_id', { mode: 'number' }).references(() => producerProfiles.id, { onDelete: 'cascade' }),
  ownerId: bigint('owner_id', { mode: 'number' }).references(() => users.id),
  // 20+ weitere Felder (capacity, geoFence, hasRefrigeration, hostContact, etc.)
  locationType: varchar('location_type', { length: 32 }), // 'public', 'private', 'shared'
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  geoIdx: index('idx_pickup_locations_geo').on(t.latitude, t.longitude),
  producerIdx: index('idx_pickup_locations_producer_id').on(t.producerId),
}));
```

**Schema-Highlights (location_memberships mit RBAC):**
```typescript
export const locationMemberships = pgTable('location_memberships', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  locationId: bigint('location_id', { mode: 'number' }).notNull().references(() => pickupLocations.id, { onDelete: 'cascade' }),
  memberId: bigint('member_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: locationRoleEnum('role').notNull(), // 'OWNER' | 'MANAGER' | 'VENDOR'
  status: membershipStatusEnum('status').notNull().default('INVITED'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  uniqueMember: uniqueIndex('idx_location_memberships_unique').on(t.locationId, t.memberId),
  memberIdx: index('idx_location_memberships_member_id').on(t.memberId),
}));
```

## Task 2: locationService (CRUD + Membership-Check)

**Files:**
- Create: `src/modules/pickup/locationService.ts`
- Create: `src/modules/pickup/__tests__/locationService.test.ts`

**locationService.ts (Skizze):**
```typescript
export const locationService = {
  async listForProducer(producerProfileId: bigint, userId: string) {
    await requireCanAccessProducerProfile(userId, producerProfileId);
    return db.select().from(pickupLocations)
      .where(and(eq(pickupLocations.producerId, producerProfileId), whereActive(pickupLocations.deletedAt)));
  },

  async create(userId: string, input: CreateLocationInput) {
    // 1. Verify producer-profile ownership
    // 2. Insert location
    // 3. Auto-create OWNER membership for current user
  },

  async update(id: bigint, userId: string, patch: UpdateLocationInput) {
    // IDOR: only OWNER or MANAGER
    await requireCanManageLocation(userId, id, ['OWNER', 'MANAGER']);
    // ... update
  },

  async softDelete(id: bigint, userId: string) {
    // IDOR: only OWNER
    await requireCanManageLocation(userId, id, ['OWNER']);
    await db.update(pickupLocations)
      .set({ deletedAt: new Date(), isActive: false })
      .where(eq(pickupLocations.id, id));
  },

  async close(id: bigint, userId: string, until: Date) {
    // Temporarily close (closedFrom, reopen later)
  },
};
```

**RBAC-Guards (in `src/lib/rbac/guards.ts`):**
```typescript
export async function requireCanManageLocation(userId: string, locationId: bigint, allowedRoles: LocationRole[]) {
  const [membership] = await db.select().from(locationMemberships)
    .where(and(
      eq(locationMemberships.locationId, locationId),
      eq(locationMemberships.memberId, userId),
      eq(locationMemberships.status, 'APPROVED')
    )).limit(1);
  if (!membership || !allowedRoles.includes(membership.role)) {
    throw new AppError(403, 'FORBIDDEN', 'Insufficient location permissions');
  }
}
```

## Task 3: slotService (Datum + Zeitfenster)

**Files:**
- Create: `src/modules/pickup/slotService.ts`
- Create: `src/modules/pickup/__tests__/slotService.test.ts`

**slotService.ts (Skizze):**
```typescript
export const slotService = {
  async list(locationId: bigint, date?: Date) {
    // Public (für Consumer-Map-Discovery)
    return db.select().from(pickupSlots)
      .where(and(
        eq(pickupSlots.pickupLocationId, locationId),
        eq(pickupSlots.isActive, true),
        date ? eq(pickupSlots.date, date) : undefined
      ));
  },

  async create(userId: string, locationId: bigint, input: CreateSlotInput) {
    // IDOR: must be OWNER or MANAGER
    await requireCanManageLocation(userId, locationId, ['OWNER', 'MANAGER']);
    return db.insert(pickupSlots).values({
      pickupLocationId: locationId,
      date: input.date,
      startTime: input.startTime, // "14:00"
      endTime: input.endTime,     // "16:00"
      maxCapacity: input.maxCapacity ?? 10,
    }).returning();
  },

  async incrementBookings(slotId: bigint) {
    // Atomic UPDATE ... RETURNING
    return db.update(pickupSlots)
      .set({ currentBookings: sql`${pickupSlots.currentBookings} + 1` })
      .where(and(
        eq(pickupSlots.id, slotId),
        lt(pickupSlots.currentBookings, pickupSlots.maxCapacity) // CAS-Pattern
      ))
      .returning();
  },
};
```

## Task 4: inventoryService (Location×Product)

**Files:**
- Create: `src/modules/pickup/inventoryService.ts`
- Create: `src/modules/pickup/__tests__/inventoryService.test.ts`

**inventoryService.ts (Skizze):**
```typescript
export const inventoryService = {
  async setStock(userId: string, locationId: bigint, productId: bigint, quantity: number) {
    // IDOR: must have access to location AND product
    await requireCanManageLocation(userId, locationId, ['OWNER', 'MANAGER']);
    await requireOwnsProduct(userId, productId);
    // Upsert: locationId + productId unique
    return db.insert(pickupLocationStock)
      .values({ locationId, productId, availableQuantity: quantity, isAvailable: true })
      .onConflictDoUpdate({
        target: [pickupLocationStock.locationId, pickupLocationStock.productId],
        set: { availableQuantity: quantity, updatedAt: new Date() }
      })
      .returning();
  },

  async listForLocation(locationId: bigint) {
    // Public
    return db.select().from(pickupLocationStock)
      .where(and(eq(pickupLocationStock.locationId, locationId), eq(pickupLocationStock.isAvailable, true)));
  },
};
```

## Task 5: membershipService (Invite + Approve)

**Files:**
- Create: `src/modules/pickup/membershipService.ts`
- Create: `src/modules/pickup/__tests__/membershipService.test.ts`

**membershipService.ts (Skizze):**
```typescript
export const membershipService = {
  async invite(userId: string, locationId: bigint, inviteeEmail: string, role: LocationRole) {
    // IDOR: must be OWNER
    await requireCanManageLocation(userId, locationId, ['OWNER']);
    // 1. Find user by email
    // 2. Insert membership with status='INVITED'
    // 3. (Optional) Send invite email
  },

  async approve(userId: string, membershipId: bigint) {
    // 1. Load membership
    // 2. Verify inviter is OWNER
    // 3. Set status='APPROVED'
  },

  async list(locationId: bigint, userId: string) {
    // IDOR: must be OWNER or MANAGER
  },
};
```

## Task 6: Routes

**Files:**
- Create: `src/routes/pickup.ts`
- Tests

**routes/pickup.ts (Skizze):**
- GET /api/pickup/locations (public, mit Geo-Filter)
- GET /api/pickup/locations/:id (public)
- POST /api/pickup/locations (auth+PRODUCER)
- PATCH /api/pickup/locations/:id (auth+OWNER)
- DELETE /api/pickup/locations/:id (auth+OWNER)
- GET /api/pickup/locations/:id/slots (public)
- POST /api/pickup/locations/:id/slots (auth+OWNER/MANAGER)
- POST /api/pickup/locations/:id/inventory (auth+OWNER/MANAGER)
- POST /api/pickup/locations/:id/invite (auth+OWNER)
- GET /api/pickup-slots (auth+PRODUCER, für Producer-Management)

## Definition of Done

- [ ] 4 Migrationen (0010-0013)
- [ ] 4 Services (location, slot, inventory, membership)
- [ ] RBAC-Guards mit Membership-Check
- [ ] Routes: ~12 Endpoints
- [ ] Tests: ≥ 80% Coverage
- [ ] All Quality-Gates PASSED
