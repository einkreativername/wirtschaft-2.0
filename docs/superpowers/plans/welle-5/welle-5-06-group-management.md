# Welle 5 Plan 06: Group-Management (Dashboard, Products, Offers, Pickup, Members)

> **Status:** 🟡 TODO | **Repo:** wirtschaft-2.0/apps/server + apps/webapp | **Aufwand:** 3-4 Tage | **Priorität:** high
> **Spec:** (zu erstellen in `docs/superpowers/specs/2026-07-24--group-management.md`)
> **Issue-Reference:** #G.1, #G.2, #G.3, #G.4, #G.5, #G.6, #G.7, #G.8 in `backlog-addendum.md` (zu erweitern)
> **Plan-Refresh:** 2026-07-24 — komplett neu für Monorepo+Group-Architektur (ADR-0007 Rev1). Groups verallgemeinern Producer/Consumer/Municipal, Memberships mit roleInGroup, IDOR-safe Endpoints.

## Goal

Group-Owner/Staff kann Group-Info, Members, Products, Offers, Pickup-Locations und Statistics verwalten. Settings (Group-Type, Subcategory, Verified-Status). Members-Invite per E-Mail (BullMQ-Job). Group-Architektur-konform (ADR-0007 Rev1).

## Architektur (Soll)

```
apps/server/src/
├── modules/user/
│   ├── userGroupService.ts           # ✅ DONE in Welle 2 Plan 01
│   └── __tests__/userGroupService.test.ts (✅ 8 Tests)
├── modules/groups/
│   ├── groupService.ts               # NEW: updateGroup, listMembers, inviteMember
│   ├── groupStatsService.ts          # NEW: revenue, top-products, customer-count
│   └── __tests__/groupService.test.ts (6 Tests)
├── modules/pickup/
│   ├── pickupService.ts              # NEW: CRUD für Pickup-Locations + Slots
│   └── __tests__/pickupService.test.ts (5 Tests)
├── routes/
│   └── group.ts                      # ✅ DONE in Welle 2 Plan 01 (Erweiterung für Sub-Routes)
└── workers/
    └── inviteMember.ts               # BullMQ-Job: E-Mail mit Invite-Link

apps/webapp/src/
├── pages/groups/
│   ├── GroupDetail.tsx               # ✅ DONE in Welle 5-01 (Public-View, Authenticated)
│   ├── GroupSettings.tsx             # NEW: Settings (Name, Description, Subcategory, Avatar)
│   ├── GroupMembers.tsx              # NEW: Members-List + Invite-Form
│   └── producer/
│       ├── GroupDashboard.tsx        # NEW: Stats + Recent-Orders + Stock-Alerts
│       ├── GroupProducts.tsx         # NEW: Products-Management (List + Create + Edit)
│       ├── GroupOffers.tsx           # NEW: Offers-Management (List + Toggle-Availability)
│       ├── GroupPickupLocations.tsx  # NEW: Pickup-Locations + Slots
│       └── GroupStatistics.tsx       # NEW: Recharts-Dashboards
└── components/group/
    ├── MemberCard.tsx
    ├── ProductForm.tsx               # react-hook-form + zod
    ├── PickupLocationForm.tsx
    └── RevenueChart.tsx              # Recharts
```

**Wichtige Architektur-Entscheidungen:**
- **Group ist die zentrale Entity** (ADR-0007 Rev1): Eine Group kann BUSINESS (mit Subcategory LANDWIRTSCHAFT, HANDWERK, etc.) oder MUNICIPAL (mit Subcategory STADT, GEMEINDE, LANDKREIS) oder CONSUMER (privates Profil) sein
- **roleInGroup:** OWNER | STAFF | MEMBER | VIEWER (Membership-Hierarchie)
- **IDOR-Safety:** Alle Mutations prüfen roleInGroup >= STAFF (für Edit) oder >= OWNER (für Group-Config)
- **Pickup-Locations sind Group-scoped:** Jede Group kann 0..N Locations haben, jede mit 0..M Slots

## Task 1: groupService (Backend) (TDD: 6 Tests)

**Files:**
- Create: `apps/server/src/modules/groups/groupService.ts`
- Create: `apps/server/src/modules/groups/__tests__/groupService.test.ts`

**groupService.ts (Soll):**
```typescript
import { db } from '@/db';
import { groups, userGroups, groupInvitations } from '@/db/schema';
import { eq, and, sql, desc } from 'drizzle-orm';
import { z } from 'zod';
import { NotFoundError, ForbiddenError, BadRequestError, ConflictError } from '@/lib/error';

const updateGroupSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional(),
  subcategory: z.string().max(64).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  addressStreet: z.string().max(255).optional(),
  addressCity: z.string().max(128).optional(),
  addressZip: z.string().max(16).optional(),
  avatarUrl: z.string().url().optional(),
});

export type UpdateGroupInput = z.infer<typeof updateGroupSchema>;

/** Verify user has at least STAFF role in group */
async function assertStaffOrOwner(userId: string, groupId: string) {
  const membership = await db.select().from(userGroups)
    .where(and(eq(userGroups.userId, userId), eq(userGroups.groupId, groupId)))
    .limit(1);
  if (!membership[0] || !['OWNER', 'STAFF'].includes(membership[0].roleInGroup)) {
    throw new ForbiddenError('Staff role required');
  }
  return membership[0];
}

export async function updateGroup(userId: string, groupId: string, input: UpdateGroupInput) {
  await assertStaffOrOwner(userId, groupId);

  const [updated] = await db.update(groups)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(groups.id, groupId))
    .returning();
  return updated;
}

export async function listMembers(userId: string, groupId: string) {
  // Members sind öffentlich (jeder authenticated user darf Members sehen)
  // ODER: nur Staff? — MVP: public within authenticated user
  return db.select({
    userId: userGroups.userId,
    roleInGroup: userGroups.roleInGroup,
    joinedAt: userGroups.joinedAt,
    displayName: users.displayName,
    email: users.email,
  })
    .from(userGroups)
    .innerJoin(users, eq(users.id, userGroups.userId))
    .where(eq(userGroups.groupId, groupId))
    .orderBy(userGroups.roleInGroup); // OWNER first
}

export async function inviteMemberByEmail(userId: string, groupId: string, email: string) {
  await assertStaffOrOwner(userId, groupId);

  // 1. Find user by email
  const [target] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!target) throw new NotFoundError('User not found');

  // 2. Already a member?
  const existing = await db.select().from(userGroups)
    .where(and(eq(userGroups.userId, target.id), eq(userGroups.groupId, groupId)))
    .limit(1);
  if (existing[0]) throw new ConflictError('Already a member');

  // 3. Add as MEMBER
  const [created] = await db.insert(userGroups)
    .values({ userId: target.id, groupId, roleInGroup: 'MEMBER' })
    .returning();

  // 4. Send notification (Welle 4 Plan 05)
  await sendPushToUser(target.id, {
    title: 'Du wurdest zu einer Gruppe hinzugefügt',
    body: `${group.name}`,
    data: { url: `/groups/${groupId}`, type: 'group.member_added' },
  });

  return created;
}

export async function changeMemberRole(userId: string, groupId: string, targetUserId: string, newRole: 'OWNER' | 'STAFF' | 'MEMBER' | 'VIEWER') {
  // Only OWNER can change roles
  const ownerCheck = await db.select().from(userGroups)
    .where(and(eq(userGroups.userId, userId), eq(userGroups.groupId, groupId), eq(userGroups.roleInGroup, 'OWNER')))
    .limit(1);
  if (!ownerCheck[0]) throw new ForbiddenError('Owner role required');

  const [updated] = await db.update(userGroups)
    .set({ roleInGroup: newRole, updatedAt: new Date() })
    .where(and(eq(userGroups.userId, targetUserId), eq(userGroups.groupId, groupId)))
    .returning();
  if (!updated) throw new NotFoundError('Member not found');
  return updated;
}

export async function removeMember(userId: string, groupId: string, targetUserId: string) {
  // OWNER or self-removal
  const isOwner = await db.select().from(userGroups)
    .where(and(eq(userGroups.userId, userId), eq(userGroups.groupId, groupId), eq(userGroups.roleInGroup, 'OWNER')))
    .limit(1);
  if (!isOwner[0] && userId !== targetUserId) {
    throw new ForbiddenError('Owner or self required');
  }

  // Cannot remove last OWNER
  if (isOwner[0]) {
    const ownerCount = await db.select({ count: sql<number>`COUNT(*)` })
      .from(userGroups)
      .where(and(eq(userGroups.groupId, groupId), eq(userGroups.roleInGroup, 'OWNER')));
    if (Number(ownerCount[0].count) === 1 && targetUserId === userId) {
      throw new BadRequestError('Cannot remove last owner');
    }
  }

  await db.delete(userGroups)
    .where(and(eq(userGroups.userId, targetUserId), eq(userGroups.groupId, groupId)));
}
```

**TDD Tests (6):**
- updateGroup: staff → 200 + updated group
- updateGroup: member (not staff) → 403
- updateGroup: not a member → 403
- inviteMemberByEmail: existing user → 201 + userGroup created
- inviteMemberByEmail: already member → 409
- removeMember: last owner cannot remove self → 400

## Task 2: pickupService (Backend) (TDD: 5 Tests)

**Files:**
- Create: `apps/server/migrations/0012_pickup_locations.sql`
- Create: `apps/server/src/modules/pickup/pickupService.ts`
- Create: `apps/server/src/modules/pickup/__tests__/pickupService.test.ts`

**Migration 0012:**
```sql
CREATE TABLE wirtschaft2.pickup_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES wirtschaft2.groups(id) ON DELETE CASCADE,
  name VARCHAR(128) NOT NULL,
  address_street VARCHAR(255) NOT NULL,
  address_city VARCHAR(128) NOT NULL,
  address_zip VARCHAR(16) NOT NULL,
  latitude DECIMAL(9,6) NOT NULL,
  longitude DECIMAL(9,6) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_pickup_locations_group_id ON wirtschaft2.pickup_locations(group_id);
CREATE INDEX idx_pickup_locations_active ON wirtschaft2.pickup_locations(group_id, is_active);

CREATE TABLE wirtschaft2.pickup_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pickup_location_id UUID NOT NULL REFERENCES wirtschaft2.pickup_locations(id) ON DELETE CASCADE,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 10,
  reserved_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_slot_times CHECK (ends_at > starts_at),
  CONSTRAINT chk_capacity CHECK (capacity > 0)
);

CREATE INDEX idx_pickup_slots_location_id ON wirtschaft2.pickup_slots(pickup_location_id);
CREATE INDEX idx_pickup_slots_starts_at ON wirtschaft2.pickup_slots(starts_at);
```

**pickupService.ts (Soll):**
```typescript
import { db } from '@/db';
import { pickupLocations, pickupSlots } from '@/db/schema';
import { eq, and, asc, gte, sql } from 'drizzle-orm';
import { z } from 'zod';
import { NotFoundError, ForbiddenError, BadRequestError } from '@/lib/error';

const createLocationSchema = z.object({
  name: z.string().min(1).max(128),
  addressStreet: z.string().min(1).max(255),
  addressCity: z.string().min(1).max(128),
  addressZip: z.string().min(1).max(16),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export async function createPickupLocation(userId: string, groupId: string, input: z.infer<typeof createLocationSchema>) {
  // IDOR-Check: user must be staff/owner
  // ... (wie updateGroup)
  const [created] = await db.insert(pickupLocations)
    .values({ groupId, ...input })
    .returning();
  return created;
}

export async function listPickupLocationsForGroup(groupId: string, onlyActive = true) {
  return db.select()
    .from(pickupLocations)
    .where(and(
      eq(pickupLocations.groupId, groupId),
      onlyActive ? eq(pickupLocations.isActive, true) : undefined,
    ));
}

const createSlotSchema = z.object({
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  capacity: z.number().int().positive().default(10),
});

export async function createPickupSlot(userId: string, locationId: string, input: z.infer<typeof createSlotSchema>) {
  // IDOR-Check
  const startsAt = new Date(input.startsAt);
  const endsAt = new Date(input.endsAt);
  if (endsAt <= startsAt) throw new BadRequestError('endsAt must be after startsAt');

  const [created] = await db.insert(pickupSlots)
    .values({ pickupLocationId: locationId, startsAt, endsAt, capacity: input.capacity })
    .returning();
  return created;
}

export async function listUpcomingSlots(locationId: string) {
  return db.select()
    .from(pickupSlots)
    .where(and(
      eq(pickupSlots.pickupLocationId, locationId),
      gte(pickupSlots.startsAt, new Date()),
    ))
    .orderBy(asc(pickupSlots.startsAt));
}
```

**TDD Tests (5):**
- createPickupLocation: staff → 201
- createPickupLocation: not staff → 403
- listPickupLocationsForGroup: onlyActive=true → filtert inactive
- createPickupSlot: endsAt <= startsAt → 400
- listUpcomingSlots: past slots werden gefiltert

## Task 3: groupStatsService (Backend) (TDD: 4 Tests)

**Files:**
- Create: `apps/server/src/modules/groups/groupStatsService.ts`
- Create: `apps/server/src/modules/groups/__tests__/groupStatsService.test.ts`

**groupStatsService.ts (Soll):**
```typescript
import { db } from '@/db';
import { orders, orderItems, products, userGroups } from '@/db/schema';
import { eq, and, sql, gte, desc } from 'drizzle-orm';

export interface GroupStats {
  revenue30dCents: number;
  orderCount30d: number;
  productCount: number;
  customerCount: number;
  revenueByDay: Array<{ date: string; cents: number }>;
  topProducts: Array<{ productId: string; productName: string; revenueCents: number; quantity: number }>;
}

export async function getGroupStats(userId: string, groupId: string): Promise<GroupStats> {
  // IDOR-Check: staff/owner
  // ...

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  // Revenue 30d
  const [revenueRow] = await db.select({
    total: sql<number>`COALESCE(SUM(${orders.totalCents}), 0)`.as('total'),
  })
    .from(orders)
    .where(and(
      eq(orders.groupId, groupId),
      gte(orders.createdAt, thirtyDaysAgo),
    ));

  // Order-Count 30d
  const [orderCountRow] = await db.select({
    count: sql<number>`COUNT(*)`.as('count'),
  })
    .from(orders)
    .where(and(
      eq(orders.groupId, groupId),
      gte(orders.createdAt, thirtyDaysAgo),
    ));

  // Product-Count
  const [productCountRow] = await db.select({
    count: sql<number>`COUNT(*)`.as('count'),
  })
    .from(products)
    .where(eq(products.groupId, groupId));

  // Customer-Count (unique consumers in last 30d)
  const [customerCountRow] = await db.select({
    count: sql<number>`COUNT(DISTINCT ${orders.consumerId})`.as('count'),
  })
    .from(orders)
    .where(and(
      eq(orders.groupId, groupId),
      gte(orders.createdAt, thirtyDaysAgo),
    ));

  // Revenue-By-Day (für Recharts)
  const revenueByDay = await db.select({
    date: sql<string>`DATE(${orders.createdAt})::text`.as('date'),
    cents: sql<number>`COALESCE(SUM(${orders.totalCents}), 0)`.as('cents'),
  })
    .from(orders)
    .where(and(
      eq(orders.groupId, groupId),
      gte(orders.createdAt, thirtyDaysAgo),
    ))
    .groupBy(sql`DATE(${orders.createdAt})`)
    .orderBy(sql`DATE(${orders.createdAt})`);

  // Top-Products (by revenue, last 30d)
  const topProducts = await db.select({
    productId: orderItems.productId,
    productName: orderItems.productName,
    revenueCents: sql<number>`SUM(${orderItems.totalCents})`.as('revenue'),
    quantity: sql<number>`SUM(${orderItems.quantity})`.as('quantity'),
  })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(and(
      eq(orders.groupId, groupId),
      gte(orders.createdAt, thirtyDaysAgo),
    ))
    .groupBy(orderItems.productId, orderItems.productName)
    .orderBy(desc(sql`SUM(${orderItems.totalCents})`))
    .limit(5);

  return {
    revenue30dCents: Number(revenueRow?.total ?? 0),
    orderCount30d: Number(orderCountRow?.count ?? 0),
    productCount: Number(productCountRow?.count ?? 0),
    customerCount: Number(customerCountRow?.count ?? 0),
    revenueByDay: revenueByDay.map((r) => ({ date: r.date, cents: Number(r.cents) })),
    topProducts: topProducts.map((p) => ({ ...p, revenueCents: Number(p.revenueCents), quantity: Number(p.quantity) })),
  };
}
```

**TDD Tests (4):**
- getGroupStats: not staff → 403
- getGroupStats: 0 orders → returns all-zero stats
- getGroupStats: 3 orders in last 30d, 5 older → nur 3 in count, korrekte revenue
- getGroupStats: top-products sortiert by revenue DESC

## Task 4: Group-Dashboard (Webapp) (TDD: 3 Tests)

**Files:**
- Create: `apps/webapp/src/pages/groups/producer/GroupDashboard.tsx`
- Create: `apps/webapp/src/pages/groups/producer/__tests__/GroupDashboard.test.tsx`
- Create: `apps/webapp/src/components/group/RevenueChart.tsx`
- Create: `apps/webapp/src/components/group/TopProductsChart.tsx`
- Modify: `apps/webapp/package.json` (recharts@^2.13)

**GroupDashboard.tsx (Soll):**
```typescript
import { useParams, Link } from 'react-router-dom';
import { useGroup, useGroupStats } from '@/lib/groups';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { RevenueChart } from '@/components/group/RevenueChart';
import { TopProductsChart } from '@/components/group/TopProductsChart';
import { Icon } from '@/components/icons';

export function GroupDashboard() {
  const { groupId } = useParams<{ groupId: string }>();
  const { data: group, isLoading: gLoading } = useGroup(groupId!);
  const { data: stats } = useGroupStats(groupId!);

  if (gLoading) return <Skeleton className="h-screen" />;
  if (!group) return <p>Group nicht gefunden</p>;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">{group.name}</h1>
          <p className="text-sm text-muted-foreground">
            {group.type} · {group.subcategory ?? '—'} {group.isVerified && <Icon name="verified" size={16} className="text-primary inline" />}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild><Link to={`/groups/${groupId}/products/new`}><Icon name="add" size={16} className="mr-2" />Neues Produkt</Link></Button>
          <Button asChild variant="outline"><Link to={`/groups/${groupId}/orders`}>Alle Bestellungen</Link></Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon="euro" title="Umsatz (30 Tage)" value={`${((stats?.revenue30dCents ?? 0) / 100).toFixed(2)} €`} />
        <StatCard icon="shopping_cart" title="Bestellungen" value={String(stats?.orderCount30d ?? 0)} />
        <StatCard icon="inventory_2" title="Produkte" value={String(stats?.productCount ?? 0)} />
        <StatCard icon="groups" title="Kunden" value={String(stats?.customerCount ?? 0)} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Umsatz-Verlauf (30 Tage)</CardTitle></CardHeader>
          <CardContent>
            {stats?.revenueByDay && <RevenueChart data={stats.revenueByDay} />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Top-Produkte</CardTitle></CardHeader>
          <CardContent>
            {stats?.topProducts && <TopProductsChart data={stats.topProducts} />}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ icon, title, value }: { icon: any; title: string; value: string }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <Icon name={icon} size={20} className="text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">{title}</p>
        <p className="text-2xl font-bold">{value}</p>
      </CardContent>
    </Card>
  );
}
```

**RevenueChart.tsx (Soll):**
```typescript
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

export function RevenueChart({ data }: { data: Array<{ date: string; cents: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data}>
        <XAxis dataKey="date" tickFormatter={(d) => format(new Date(d), 'dd.MM', { locale: de })} />
        <YAxis tickFormatter={(v) => `${(v / 100).toFixed(0)}€`} />
        <Tooltip formatter={(v: number) => `${(v / 100).toFixed(2)} €`} />
        <Line type="monotone" dataKey="cents" stroke="hsl(var(--primary))" strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  );
}
```

**TDD Tests (3):**
- GroupDashboard: loading → Skeleton
- GroupDashboard: loaded → 4 StatCards + 2 Charts
- GroupDashboard: verified-badge sichtbar wenn isVerified=true

## Task 5: Group-Products-Management (TDD: 4 Tests)

**Files:**
- Create: `apps/webapp/src/pages/groups/producer/GroupProducts.tsx`
- Create: `apps/webapp/src/pages/groups/producer/GroupProductNew.tsx`
- Create: `apps/webapp/src/pages/groups/producer/GroupProductEdit.tsx`
- Create: `apps/webapp/src/components/group/ProductForm.tsx` (react-hook-form + zod)
- Create: `apps/webapp/src/lib/groups.ts` (useGroup, useGroupStats, useGroupProducts)

**lib/groups.ts (Soll):**
```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api';

export function useGroup(id: string) {
  return useQuery({ queryKey: ['group', id], queryFn: () => apiGet<Group>(`/groups/${id}`) });
}

export function useGroupStats(id: string) {
  return useQuery({ queryKey: ['group-stats', id], queryFn: () => apiGet<GroupStats>(`/groups/${id}/stats`) });
}

export function useGroupProducts(id: string) {
  return useQuery({ queryKey: ['group-products', id], queryFn: () => apiGet<{ products: Product[] }>(`/groups/${id}/products`) });
}

export function useUpdateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { groupId: string; data: Partial<Group> }) => apiPatch(`/groups/${input.groupId}`, input.data),
    onSuccess: (_, vars) => qc.invalidateQueries({ queryKey: ['group', vars.groupId] }),
  });
}

export function useInviteMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { groupId: string; email: string }) => apiPost(`/groups/${input.groupId}/invite`, { email: input.email }),
    onSuccess: (_, vars) => qc.invalidateQueries({ queryKey: ['group', vars.groupId, 'members'] }),
  });
}
```

**ProductForm.tsx (Soll):**
- react-hook-form + zod-Resolver
- Felder: name, description, priceCents (Number-Input), unit (Select), category, stock, isAvailable
- Submit-Button "Speichern"
- Cancel-Button → navigiert zurück

**TDD Tests (4):**
- ProductForm: required fields empty → validation errors shown
- ProductForm: valid input → calls onSubmit
- GroupProducts: 3 products → shows 3 rows
- GroupProductNew: submit → calls useCreateProduct

## Task 6: Group-Settings + Members (TDD: 3 Tests)

**Files:**
- Create: `apps/webapp/src/pages/groups/GroupSettings.tsx`
- Create: `apps/webapp/src/pages/groups/GroupMembers.tsx`
- Create: `apps/webapp/src/components/group/MemberCard.tsx`

**GroupSettings.tsx:**
- Form: name, description, subcategory (Select), address (street/city/zip), avatarUrl
- Save-Button → useUpdateGroup
- "Verify-Group" Button (nur für Owner, sichtbar wenn !isVerified) — TODO Welle 6 mit Admin-Verification

**GroupMembers.tsx:**
- List of MemberCards (avatar, displayName, roleInGroup-Badge, joined date)
- "Mitglied einladen" Form (E-Mail-Input + Invite-Button)
- Für jeden Member: "Rolle ändern" Dropdown (nur OWNER) + "Entfernen" Button (nur OWNER oder self)

**TDD Tests (3):**
- GroupSettings: form valid → updates group
- GroupMembers: invite email → calls useInviteMember
- MemberCard: zeigt roleInGroup-Badge mit korrekter Farbe

## Task 7: GroupPickupLocations (TDD: 3 Tests)

**Files:**
- Create: `apps/webapp/src/pages/groups/producer/GroupPickupLocations.tsx`
- Create: `apps/webapp/src/components/group/PickupLocationForm.tsx`

**GroupPickupLocations.tsx:**
- List of Locations (Name, Address, Active-Toggle)
- "Neue Location" Button → öffnet Form
- Klick auf Location → expand für Slot-Management (kommt Welle 6)

**TDD Tests (3):**
- GroupPickupLocations: 0 locations → empty-state
- GroupPickupLocations: 2 locations → 2 cards
- PickupLocationForm: invalid lat/lng → validation error

## Task 8: Router-Integration (TODO)

**Files:**
- Modify: `apps/webapp/src/router.tsx`

**router.tsx (Erweiterung):**
```typescript
{ path: 'groups/:groupId', element: <AuthGuard><PageTransition><GroupDetail /></PageTransition></AuthGuard> },
{ path: 'groups/:groupId/dashboard', element: <AuthGuard requireOnboarded><PageTransition><GroupDashboard /></PageTransition></AuthGuard> },
{ path: 'groups/:groupId/products', element: <AuthGuard requireOnboarded><PageTransition><GroupProducts /></PageTransition></AuthGuard> },
{ path: 'groups/:groupId/products/new', element: <AuthGuard requireOnboarded><PageTransition><GroupProductNew /></PageTransition></AuthGuard> },
{ path: 'groups/:groupId/products/:productId', element: <AuthGuard requireOnboarded><PageTransition><GroupProductEdit /></PageTransition></AuthGuard> },
{ path: 'groups/:groupId/members', element: <AuthGuard requireOnboarded><PageTransition><GroupMembers /></PageTransition></AuthGuard> },
{ path: 'groups/:groupId/settings', element: <AuthGuard requireOnboarded><PageTransition><GroupSettings /></PageTransition></AuthGuard> },
{ path: 'groups/:groupId/pickup-locations', element: <AuthGuard requireOnboarded><PageTransition><GroupPickupLocations /></PageTransition></AuthGuard> },
{ path: 'groups/:groupId/orders', element: <AuthGuard requireOnboarded><PageTransition><ProducerOrdersKanbanPage /></PageTransition></AuthGuard> },
```

## Definition of Done

- [ ] Migration 0012 (pickup_locations + pickup_slots) ausgeführt
- [ ] groupService mit updateGroup, listMembers, inviteMember, changeMemberRole, removeMember + 6 Tests
- [ ] pickupService mit CRUD + Slot-Management + 5 Tests
- [ ] groupStatsService mit 4-Stat-Endpoint + Revenue/Top-Products + 4 Tests
- [ ] GroupDashboard mit 4 StatCards + 2 Recharts + 3 Tests
- [ ] GroupProducts + GroupProductNew + GroupProductEdit + ProductForm + 4 Tests
- [ ] GroupSettings + GroupMembers + MemberCard + 3 Tests
- [ ] GroupPickupLocations + PickupLocationForm + 3 Tests
- [ ] Router-Integration für 9 Group-Routes
- [ ] Push-Notification-Integration (Member-Added, siehe Welle 4 Plan 05)
- [ ] i18n-Keys für group.* (de + en)
- [ ] Tests: ≥ 75% Coverage
- [ ] All Quality-Gates: typecheck + lint + test + build PASSED

## Backlog-Reference

`docs/superpowers/issues/backlog-addendum.md` (zu erweitern):
- #G.1 groupService + groupMember-CRUD (TODO)
- #G.2 pickupService (TODO)
- #G.3 groupStatsService (TODO)
- #G.4 GroupDashboard (TODO)
- #G.5 GroupProducts-Management (TODO)
- #G.6 GroupSettings (TODO)
- #G.7 GroupMembers + Invite (TODO)
- #G.8 GroupPickupLocations (TODO)

## Out-of-Scope (für später)

- **Group-Analytics (Conversion-Rate, Retention):** Welle 8
- **Multi-Group-Dashboard (User mit 5 Groups):** Welle 6
- **Group-Branding (Custom-Theme, Logo):** Welle 8
- **Subscription-Orders (wöchentliche Lieferung):** Welle 7
- **Group-Billing (Abo-Modell für Premium-Features):** Welle 8
- **Producer-Verification-Workflow (Admin approval):** Welle 6
