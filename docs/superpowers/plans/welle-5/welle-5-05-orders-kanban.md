# Welle 5 Plan 05: Consumer-Orders-View + Producer-Kanban

> **Status:** 🟡 TODO | **Repo:** wirtschaft-2.0/apps/server + apps/webapp | **Aufwand:** 2-3 Tage | **Priorität:** high
> **Spec:** (zu erstellen in `docs/superpowers/specs/2026-07-24--orders-kanban.md`)
> **Issue-Reference:** #5.7, #5.8, #5.9 in `backlog-addendum.md` (zu erweitern)
> **Plan-Refresh:** 2026-07-24 — komplett neu für Monorepo+Group-Architektur. State-Machine-Validierung, Realtime-Updates via Polling (kein WebSocket im MVP).

## Goal

Consumer sieht eigene Orders mit Live-Status (Order-List + Order-Detail mit Timeline), Producer verwaltet Orders per Kanban mit Drag-and-Drop. State-Machine-Validierung verhindert ungültige Übergänge. Realtime via TanStack-Query-Polling (10s) — WebSocket erst in Welle 6 (Welle 3 Plan 01 ist nicht umgesetzt).

## Architektur (Soll)

```
apps/server/src/
├── modules/orders/
│   ├── orderService.ts               # ✅ DONE in Welle 5-04
│   ├── orderStateMachine.ts          # ✅ DONE in Welle 5-04
│   ├── listOrders.ts                 # NEW: listOrdersForUser, listOrdersForGroup
│   └── __tests__/listOrders.test.ts  (4 Tests)
└── routes/order.ts                   # ✅ DONE in Welle 5-04 (GET /orders, GET /orders/:id)

apps/webapp/src/
├── pages/orders/
│   ├── OrdersListPage.tsx            # Consumer-View mit Tabs (Status-Filter)
│   ├── OrderDetailPage.tsx           # Order-Detail mit Timeline
│   └── producer/
│       └── ProducerOrdersKanbanPage.tsx  # Kanban mit Drag-and-Drop (@dnd-kit)
├── components/orders/
│   ├── OrderCard.tsx                 # List-Item (id, group, status, total, date)
│   ├── OrderStatusBadge.tsx          # Status-Pill mit Farbe + Icon
│   ├── OrderTimeline.tsx             # Status-History mit Date-Time
│   ├── KanbanColumn.tsx              # Spalte für DnD
│   └── KanbanCard.tsx                # Draggable-Card
└── lib/orders.ts                     # useOrders, useOrder, useProducerOrders
```

**Wichtige Entscheidungen:**
- **Polling statt WebSocket:** TanStack-Query `refetchInterval: 10_000` (10s) — reicht für MVP, WebSocket kommt Welle 6
- **@dnd-kit statt react-beautiful-dnd:** Modern, a11y, kleiner Bundle (~30KB vs 100KB+)
- **State-Machine-Validierung am Server:** Client darf optimistisch DnD, Server ist Source-of-Truth

## Task 1: listOrders (Backend) (TDD: 4 Tests)

**Files:**
- Create: `apps/server/src/modules/orders/listOrders.ts`
- Create: `apps/server/src/modules/orders/__tests__/listOrders.test.ts`
- Modify: `apps/server/src/modules/orders/orderService.ts` (re-export list-Functions)

**listOrders.ts (Soll):**
```typescript
import { db } from '@/db';
import { orders, orderItems, groups, users } from '@/db/schema';
import { eq, and, desc, sql, type SQL } from 'drizzle-orm';

export async function listOrdersForUser(userId: string, statusFilter?: string, limit = 50) {
  const where = and(
    eq(orders.consumerId, userId),
    statusFilter ? eq(orders.status, statusFilter as any) : undefined,
  );

  const result = await db.select({
    id: orders.id,
    groupId: orders.groupId,
    groupName: groups.name,
    status: orders.status,
    totalCents: orders.totalCents,
    itemCount: sql<number>`(SELECT COUNT(*) FROM wirtschaft2.order_items WHERE order_id = ${orders.id})`.as('item_count'),
    createdAt: orders.createdAt,
  })
    .from(orders)
    .innerJoin(groups, eq(groups.id, orders.groupId))
    .where(where)
    .orderBy(desc(orders.createdAt))
    .limit(limit);

  return result;
}

export async function listOrdersForGroup(userId: string, groupId: string, statusFilter?: string) {
  // 1. Verify user is staff/owner of the group
  const membership = await db.select()
    .from(userGroups)
    .where(and(eq(userGroups.userId, userId), eq(userGroups.groupId, groupId)))
    .limit(1);
  if (!membership[0] || !['OWNER', 'STAFF'].includes(membership[0].roleInGroup)) {
    throw new ForbiddenError('Not a staff member of this group');
  }

  // 2. List orders
  const where = and(
    eq(orders.groupId, groupId),
    statusFilter ? eq(orders.status, statusFilter as any) : undefined,
  );

  return db.select({ /* same as above */ })
    .from(orders)
    .where(where)
    .orderBy(desc(orders.createdAt));
}
```

**TDD Tests (4):**
- listOrdersForUser: 3 orders von user, ohne filter → 3 results, sortiert by createdAt DESC
- listOrdersForUser: filter status=PENDING → nur PENDING-orders
- listOrdersForGroup: user nicht staff → 403
- listOrdersForGroup: staff → orders der group

## Task 2: Order-Detail-Endpoint mit Timeline (TDD: 3 Tests)

**Files:**
- Modify: `apps/server/src/modules/orders/orderService.ts` (add getOrderWithTimeline)

**orderService.ts (Erweiterung):**
```typescript
export async function getOrderWithTimeline(orderId: string, userId: string) {
  // 1. Load order
  const [order] = await db.select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!order) return null;

  // 2. IDOR-Check: user must be consumer, group-staff, or admin
  const isConsumer = order.consumerId === userId;
  let isStaff = false;
  if (!isConsumer) {
    const membership = await db.select().from(userGroups)
      .where(and(eq(userGroups.userId, userId), eq(userGroups.groupId, order.groupId)))
      .limit(1);
    isStaff = !!membership[0] && ['OWNER', 'STAFF'].includes(membership[0].roleInGroup);
  }
  if (!isConsumer && !isStaff) return null; // 404 (kein Existence-Leak)

  // 3. Load items
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));

  // 4. Build timeline (from order timestamps)
  const timeline = [
    { status: 'PENDING', at: order.createdAt },
    order.confirmedAt ? { status: 'CONFIRMED', at: order.confirmedAt } : null,
    // ... (weitere Status-Übergänge bräuchten separate History-Tabelle, TODO in Welle 6)
    order.completedAt ? { status: 'COMPLETED', at: order.completedAt } : null,
  ].filter(Boolean);

  return {
    ...order,
    items,
    timeline,
  };
}
```

**Wichtige Einschränkung (TODO Welle 6):** Timeline ist aktuell nur PENDING + CONFIRMED + COMPLETED. Für PREPARING/READY/CANCELED bräuchte eine `order_status_history` Tabelle. Erweiterung in Welle 6 wenn Kanban-Drag-Drop live-tracken soll.

**TDD Tests (3):**
- getOrderWithTimeline: order existiert + user ist consumer → returns full order
- getOrderWithTimeline: user nicht consumer + nicht staff → returns null (404)
- getOrderWithTimeline: order mit confirmedAt → timeline hat CONFIRMED entry

## Task 3: Consumer-OrdersListPage (TDD: 3 Tests)

**Files:**
- Create: `apps/webapp/src/pages/orders/OrdersListPage.tsx`
- Create: `apps/webapp/src/pages/orders/__tests__/OrdersListPage.test.tsx`
- Create: `apps/webapp/src/lib/orders.ts`

**lib/orders.ts (Soll):**
```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPatch } from '@/lib/api';

export function useOrders(statusFilter?: string) {
  return useQuery({
    queryKey: ['orders', statusFilter],
    queryFn: () => {
      const url = new URLSearchParams();
      if (statusFilter) url.set('status', statusFilter);
      return apiGet<{ orders: OrderSummary[] }>(`/orders?${url.toString()}`);
    },
    refetchInterval: 10_000, // Polling
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: ['order', id],
    queryFn: () => apiGet<OrderDetail>(`/orders/${id}`),
    refetchInterval: 10_000,
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiPatch(`/orders/${id}/status`, { event: 'CANCEL' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['order'] });
    },
  });
}
```

**OrdersListPage.tsx (Soll):**
```typescript
import { useState } from 'react';
import { useOrders } from '@/lib/orders';
import { OrderCard } from '@/components/orders/OrderCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useTranslation } from 'react-i18next';

const TABS = [
  { value: 'all', label: 'Alle' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Bestätigt' },
  { value: 'PREPARING', label: 'In Vorbereitung' },
  { value: 'READY', label: 'Abholbereit' },
  { value: 'COMPLETED', label: 'Abgeschlossen' },
];

export function OrdersListPage() {
  const { t } = useTranslation();
  const [tab, setTab] = useState('all');
  const statusFilter = tab === 'all' ? undefined : tab;
  const { data, isLoading } = useOrders(statusFilter);

  if (isLoading) return <div className="container py-8 space-y-3">{Array.from({length: 5}).map((_,i) => <Skeleton key={i} className="h-24" />)}</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Meine Bestellungen</h1>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          {TABS.map((t) => <TabsTrigger key={t.value} value={t.value}>{t.label}</TabsTrigger>)}
        </TabsList>

        <TabsContent value={tab} className="space-y-3 mt-6">
          {data?.orders.length === 0 ? (
            <p className="text-center text-muted-foreground py-12">Keine Bestellungen in dieser Kategorie.</p>
          ) : (
            data?.orders.map((o) => <OrderCard key={o.id} order={o} />)
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

**TDD Tests (3):**
- OrdersListPage: 0 orders → shows empty-state
- OrdersListPage: 3 orders → shows 3 OrderCards
- OrdersListPage: tab-switch → refetches mit neuem status-filter

## Task 4: OrderDetailPage (TDD: 3 Tests)

**Files:**
- Create: `apps/webapp/src/pages/orders/OrderDetailPage.tsx`
- Create: `apps/webapp/src/components/orders/OrderTimeline.tsx`
- Create: `apps/webapp/src/components/orders/OrderStatusBadge.tsx`

**OrderStatusBadge.tsx (Soll):**
```typescript
import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/icons';

const STATUS_MAP = {
  PENDING: { variant: 'secondary' as const, icon: 'schedule' as const, label: 'Pending' },
  CONFIRMED: { variant: 'default' as const, icon: 'check_circle' as const, label: 'Bestätigt' },
  PREPARING: { variant: 'default' as const, icon: 'inventory_2' as const, label: 'In Vorbereitung' },
  READY: { variant: 'default' as const, icon: 'storefront' as const, label: 'Abholbereit' },
  COMPLETED: { variant: 'secondary' as const, icon: 'verified' as const, label: 'Abgeschlossen' },
  CANCELED: { variant: 'destructive' as const, icon: 'close' as const, label: 'Storniert' },
  REFUNDED: { variant: 'destructive' as const, icon: 'undo' as const, label: 'Erstattet' },
};

export function OrderStatusBadge({ status }: { status: keyof typeof STATUS_MAP }) {
  const cfg = STATUS_MAP[status];
  return (
    <Badge variant={cfg.variant} className="gap-1">
      <Icon name={cfg.icon} size={14} />
      {cfg.label}
    </Badge>
  );
}
```

**OrderTimeline.tsx (Soll):**
```typescript
import { motion } from 'motion/react';
import { OrderStatusBadge } from './OrderStatusBadge';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

export function OrderTimeline({ timeline }: { timeline: Array<{ status: string; at: string }> }) {
  return (
    <ol className="space-y-4">
      {timeline.map((entry, i) => (
        <motion.li
          key={entry.status}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.1 }}
          className="flex items-center gap-3"
        >
          <div className="h-2 w-2 rounded-full bg-primary" />
          <OrderStatusBadge status={entry.status as any} />
          <time className="text-sm text-muted-foreground">
            {format(new Date(entry.at), 'dd.MM.yyyy HH:mm', { locale: de })}
          </time>
        </motion.li>
      ))}
    </ol>
  );
}
```

**OrderDetailPage.tsx (Soll):**
```typescript
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useOrder, useCancelOrder } from '@/lib/orders';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { OrderTimeline } from '@/components/orders/OrderTimeline';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: order, isLoading } = useOrder(id!);
  const { mutate: cancel } = useCancelOrder();

  if (isLoading) return <Skeleton className="h-96 m-4" />;
  if (!order) return <p className="container py-8">Bestellung nicht gefunden</p>;

  const canCancel = ['PENDING', 'CONFIRMED'].includes(order.status);

  return (
    <div className="container mx-auto px-4 py-8">
      <Link to="/orders" className="text-sm text-muted-foreground hover:text-foreground">← Zurück zu Bestellungen</Link>

      <div className="flex items-center gap-4 my-6">
        <h1 className="text-2xl font-bold">Bestellung #{order.id.slice(-8)}</h1>
        <OrderStatusBadge status={order.status} />
      </div>

      <OrderTimeline timeline={order.timeline} />

      <Card className="mt-6">
        <CardContent className="pt-6">
          <h2 className="font-semibold mb-3">Artikel</h2>
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between py-2">
              <span>{item.quantity}× {item.productName}</span>
              <span>{(item.totalCents / 100).toFixed(2)} €</span>
            </div>
          ))}
          <hr className="my-3" />
          <div className="flex justify-between font-bold text-lg">
            <span>Gesamt</span>
            <span>{(order.totalCents / 100).toFixed(2)} €</span>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardContent className="pt-6">
          <h2 className="font-semibold mb-3">Rechnungsadresse</h2>
          <address className="not-italic text-sm">
            {order.billingAddress.name}<br />
            {order.billingAddress.street}<br />
            {order.billingAddress.zip} {order.billingAddress.city}<br />
            {order.billingAddress.country}
          </address>
        </CardContent>
      </Card>

      {canCancel && (
        <Button variant="destructive" className="mt-6" onClick={() => {
          if (confirm('Bestellung wirklich stornieren?')) cancel(order.id);
        }}>
          Bestellung stornieren
        </Button>
      )}
    </div>
  );
}
```

**TDD Tests (3):**
- OrderDetailPage: loading → Skeleton
- OrderDetailPage: order geladen → shows timeline + items
- OrderDetailPage: status COMPLETED → cancel-Button nicht sichtbar

## Task 5: Producer-Kanban (TDD: 4 Tests)

**Files:**
- Create: `apps/webapp/src/pages/orders/producer/ProducerOrdersKanbanPage.tsx`
- Create: `apps/webapp/src/components/orders/KanbanColumn.tsx`
- Create: `apps/webapp/src/components/orders/KanbanCard.tsx`
- Create: `apps/webapp/src/lib/orders.ts` (add useProducerOrders)
- Modify: `apps/webapp/package.json` (`@dnd-kit/core@^6`, `@dnd-kit/sortable@^8`)

**lib/orders.ts (Erweiterung):**
```typescript
export function useProducerOrders(groupId: string, statusFilter?: string) {
  return useQuery({
    queryKey: ['producer-orders', groupId, statusFilter],
    queryFn: () => {
      const url = new URLSearchParams();
      if (statusFilter) url.set('status', statusFilter);
      return apiGet<{ orders: OrderSummary[] }>(`/groups/${groupId}/orders?${url.toString()}`);
    },
    refetchInterval: 10_000,
  });
}
```

**ProducerOrdersKanbanPage.tsx (Soll):**
```typescript
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { DndContext, DragEndEvent, type DragStartEvent } from '@dnd-kit/core';
import { useProducerOrders } from '@/lib/orders';
import { useUpdateOrderStatus } from '@/lib/orders';
import { KanbanColumn } from '@/components/orders/KanbanColumn';
import { KanbanCard } from '@/components/orders/KanbanCard';
import { Skeleton } from '@/components/ui/skeleton';

const COLUMNS = [
  { id: 'PENDING', label: 'Neu' },
  { id: 'CONFIRMED', label: 'Bestätigt' },
  { id: 'PREPARING', label: 'In Vorbereitung' },
  { id: 'READY', label: 'Abholbereit' },
  { id: 'COMPLETED', label: 'Abgeschlossen' },
];

const STATUS_TO_EVENT: Record<string, string> = {
  CONFIRMED: 'CONFIRM',
  PREPARING: 'START_PREPARING',
  READY: 'MARK_READY',
  COMPLETED: 'COMPLETE',
};

export function ProducerOrdersKanbanPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { data, isLoading } = useProducerOrders(groupId!);
  const { mutate: updateStatus } = useUpdateOrderStatus();

  const onDragEnd = (event: DragEndEvent) => {
    const orderId = String(event.active.id);
    const newStatus = String(event.over?.id);
    const eventType = STATUS_TO_EVENT[newStatus];
    if (eventType) updateStatus({ orderId, event: eventType });
  };

  if (isLoading) return <Skeleton className="h-screen" />;

  const ordersByStatus = (data?.orders ?? []).reduce((acc, o) => {
    (acc[o.status] = acc[o.status] || []).push(o);
    return acc;
  }, {} as Record<string, typeof data.orders>);

  return (
    <DndContext onDragEnd={onDragEnd}>
      <div className="h-[calc(100vh-4rem)] overflow-x-auto p-4">
        <div className="flex gap-4 min-w-max">
          {COLUMNS.map((col) => (
            <KanbanColumn key={col.id} id={col.id} title={col.label} count={ordersByStatus[col.id]?.length ?? 0}>
              {(ordersByStatus[col.id] ?? []).map((o) => (
                <KanbanCard key={o.id} order={o} />
              ))}
            </KanbanColumn>
          ))}
        </div>
      </div>
    </DndContext>
  );
}
```

**KanbanColumn.tsx (Soll):**
```typescript
import { useDroppable } from '@dnd-kit/core';

export function KanbanColumn({ id, title, count, children }: { id: string; title: string; count: number; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={`w-80 flex-shrink-0 bg-muted/30 rounded-lg p-3 ${isOver ? 'ring-2 ring-primary' : ''}`}
    >
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold">{title}</h2>
        <span className="text-sm text-muted-foreground">{count}</span>
      </div>
      <div className="space-y-2 min-h-[100px]">
        {children}
      </div>
    </div>
  );
}
```

**KanbanCard.tsx (Soll):**
```typescript
import { useDraggable } from '@dnd-kit/core';
import { Card, CardContent } from '@/components/ui/card';
import { OrderStatusBadge } from './OrderStatusBadge';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

export function KanbanCard({ order }: { order: OrderSummary }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: order.id });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;

  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
      <Card className="cursor-grab active:cursor-grabbing">
        <CardContent className="pt-4 space-y-2">
          <p className="text-sm text-muted-foreground">#{order.id.slice(-8)}</p>
          <p className="font-medium">{order.itemCount} Artikel · {(order.totalCents / 100).toFixed(2)} €</p>
          <p className="text-xs text-muted-foreground">{format(new Date(order.createdAt), 'dd.MM HH:mm', { locale: de })}</p>
        </CardContent>
      </Card>
    </div>
  );
}
```

**TDD Tests (4):**
- Kanban: 5 columns werden gerendert
- Kanban: drop auf PREPARING → triggert useUpdateOrderStatus mit event=START_PREPARING
- Kanban: invalid drop (z.B. PENDING→COMPLETED) → State-Machine blockt am Server (Test via mock-Endpoint)
- KanbanCard: hat draggable attributes

## Task 6: Router-Integration (TODO)

**Files:**
- Modify: `apps/webapp/src/router.tsx`

**router.tsx (Erweiterung):**
```typescript
import { OrdersListPage } from './pages/orders/OrdersListPage';
import { OrderDetailPage } from './pages/orders/OrderDetailPage';
import { ProducerOrdersKanbanPage } from './pages/orders/producer/ProducerOrdersKanbanPage';

// In children:
{ path: 'orders', element: <AuthGuard><PageTransition><OrdersListPage /></PageTransition></AuthGuard> },
{ path: 'orders/:id', element: <AuthGuard><PageTransition><OrderDetailPage /></PageTransition></AuthGuard> },
{ path: 'groups/:groupId/orders', element: <AuthGuard requireOnboarded><PageTransition><ProducerOrdersKanbanPage /></PageTransition></AuthGuard> },
```

## Definition of Done

- [ ] listOrders + getOrderWithTimeline (7 Tests)
- [ ] Consumer-OrdersListPage mit Tabs (3 Tests)
- [ ] OrderDetailPage mit Timeline + Cancel-Button (3 Tests)
- [ ] Producer-Kanban mit @dnd-kit (4 Tests)
- [ ] useUpdateOrderStatus mit Optimistic-Update + Rollback
- [ ] Router-Integration für /orders, /orders/:id, /groups/:groupId/orders
- [ ] Push-Notification-Integration (Order-Status-Update, siehe Welle 4 Plan 05)
- [ ] i18n-Keys für orders (de + en)
- [ ] Tests: ≥ 75% Coverage
- [ ] All Quality-Gates: typecheck + lint + test + build PASSED
- [ ] Manual E2E-Test: Consumer bestellt → Producer bekommt in Kanban → Drag von PENDING→CONFIRMED → Consumer sieht Status-Update nach Polling-Cycle

## Backlog-Reference

`docs/superpowers/issues/backlog-addendum.md` (zu erweitern):
- #5.7 Order-History in Profile — TODO (jetzt dedizierte /orders-Route)
- #5.8 Order-Detail mit Timeline — TODO
- #5.9 Producer-Kanban mit Drag-and-Drop — TODO
- #5.10 Order-Status-History-Tabelle (für vollständige Timeline) — TODO Welle 6

## Out-of-Scope (für später)

- **WebSocket-basierte Realtime-Updates:** Welle 6 (Welle 3 Plan 01)
- **Producer-Order-Notifications per E-Mail:** Welle 6
- **Producer-Statistics (Umsatz, Top-Produkte):** Welle 6
- **Bulk-Status-Update (Multi-Select):** Welle 8
