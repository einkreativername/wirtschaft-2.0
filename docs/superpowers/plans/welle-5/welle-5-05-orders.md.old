# Welle 5 Plan 05: Consumer-Orders + Producer-Kanban

> **Status:** Draft | **Repo:** wirtschaft-webapp | **Aufwand:** 2 Tage
> **Spec:** `docs/superpowers/specs/welle-5/README.md`

## Goal

Consumer sieht eigene Orders mit Live-Status, Producer verwaltet Orders per Kanban mit Drag-and-Drop.

## Task 1: Consumer Orders-Pages

**Files:**
- Create: `src/pages/consumer/OrdersList.tsx`
- Create: `src/pages/consumer/OrderDetail.tsx`
- Create: `src/lib/queries/order.ts` (useOrders, useOrder, useUpdateOrderStatus)
- Create: `src/components/orders/OrderCard.tsx`
- Create: `src/components/orders/OrderStatusBadge.tsx`
- Create: `src/components/orders/OrderTimeline.tsx`

**OrdersList.tsx (Skizze):**
```tsx
import { useOrders } from '@/lib/queries/order';
import { OrderCard } from '@/components/orders/OrderCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTranslation } from 'react-i18next';

export function OrdersList() {
  const { t } = useTranslation();
  const { data: orders, isLoading } = useOrders();

  if (isLoading) return <Skeleton className="h-96" />;

  const byStatus = (orders ?? []).reduce((acc, o) => {
    if (!acc[o.status]) acc[o.status] = [];
    acc[o.status].push(o);
    return acc;
  }, {} as Record<string, typeof orders>);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">{t('orders.title')}</h1>

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">Alle</TabsTrigger>
          <TabsTrigger value="PENDING">{t('orders.pending')}</TabsTrigger>
          <TabsTrigger value="CONFIRMED">{t('orders.confirmed')}</TabsTrigger>
          <TabsTrigger value="READY">{t('orders.ready')}</TabsTrigger>
          <TabsTrigger value="COMPLETED">{t('orders.completed')}</TabsTrigger>
        </TabsList>
        <TabsContent value="all">
          {orders?.map((o) => <OrderCard key={o.id} order={o} />)}
        </TabsContent>
        {/* etc. */}
      </Tabs>
    </div>
  );
}
```

**OrderCard.tsx (Skizze):**
```tsx
import { Link } from 'react-router-dom';
import type { Order } from '@/lib/queries/order';
import { Card, CardContent } from '@/components/ui/card';
import { OrderStatusBadge } from './OrderStatusBadge';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

export function OrderCard({ order }: { order: Order }) {
  return (
    <Link to={`/consumer/orders/${order.id}`}>
      <Card className="mb-3 hover:shadow-md transition-shadow">
        <CardContent className="p-4 flex items-center gap-4">
          <div className="flex-1">
            <p className="text-sm text-gray-600">#{order.id.slice(-8)}</p>
            <p className="font-medium">{order.producerName}</p>
            <p className="text-sm text-gray-500">{order.items.length} Artikel</p>
          </div>
          <div>
            <OrderStatusBadge status={order.status} />
            <p className="text-xs text-gray-500 mt-1">
              {format(new Date(order.createdAt), 'dd.MM.yyyy', { locale: de })}
            </p>
          </div>
          <p className="font-bold text-lg">{order.totalAmount.toFixed(2)} €</p>
        </CardContent>
      </Card>
    </Link>
  );
}
```

**OrderDetail.tsx (Skizze):**
```tsx
import { useParams } from 'react-router-dom';
import { useOrder } from '@/lib/queries/order';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { OrderTimeline } from '@/components/orders/OrderTimeline';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from 'react-i18next';
import { useSocket } from '@/hooks/useSocket';

export function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { data: order, isLoading } = useOrder(id!);

  // Realtime: invalidate on order:status-changed
  useSocket('order:status-changed', (payload) => {
    if (payload.orderId === id) {
      // Invalidate query
    }
  });

  if (isLoading) return <Skeleton className="h-96" />;
  if (!order) return <p>Bestellung nicht gefunden</p>;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-6">
        <h1 className="text-2xl font-bold">Bestellung #{order.id.slice(-8)}</h1>
        <OrderStatusBadge status={order.status} />
      </div>

      <OrderTimeline order={order} />

      <Card className="mt-6">
        <CardContent className="p-4">
          <h2 className="font-semibold mb-3">Artikel</h2>
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between py-2">
              <span>{item.quantity}× {item.productNameSnapshot}</span>
              <span>{item.totalPrice.toFixed(2)} €</span>
            </div>
          ))}
          <hr className="my-3" />
          <div className="flex justify-between font-bold text-lg">
            <span>Gesamt</span>
            <span>{order.totalAmount.toFixed(2)} €</span>
          </div>
        </CardContent>
      </Card>

      {order.status === 'PENDING' && (
        <Button variant="destructive" className="mt-4">
          Bestellung stornieren
        </Button>
      )}
    </div>
  );
}
```

**Tests:**
- OrdersList: shows orders grouped by status
- OrderCard: links to detail
- OrderDetail: shows timeline + items
- Realtime: invalidates on status change

## Task 2: Producer-Kanban

**Files:**
- Create: `src/pages/producer/OrdersKanban.tsx`
- Create: `src/components/orders/KanbanColumn.tsx`
- Create: `src/components/orders/KanbanCard.tsx`
- Create: `src/lib/queries/order.ts` (useProducerOrders, useUpdateOrderStatus)
- Modify: `src/lib/socket.ts` (Auto-Refetch on order:new)

**OrdersKanban.tsx (Skizze):**
```tsx
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { useProducerOrders, useUpdateOrderStatus } from '@/lib/queries/order';
import { orderStateMachine } from '@/../../wirtschaft-server/src/modules/order/orderStateMachine';
import { KanbanColumn } from '@/components/orders/KanbanColumn';
import { KanbanCard } from '@/components/orders/KanbanCard';
import { useSocket } from '@/hooks/useSocket';

const COLUMNS = [
  { id: 'PENDING', label: 'Neu' },
  { id: 'CONFIRMED', label: 'Bestätigt' },
  { id: 'PREPARING', label: 'In Vorbereitung' },
  { id: 'READY', label: 'Abholbereit' },
  { id: 'COMPLETED', label: 'Abgeschlossen' },
];

export function OrdersKanban() {
  const { data: orders } = useProducerOrders();
  const { mutate: updateStatus } = useUpdateOrderStatus();

  useSocket('order:new', () => {
    // Invalidate query → neue Order erscheint
  });

  const onDragEnd = (result: any) => {
    if (!result.destination) return;
    const orderId = result.draggableId;
    const newStatus = result.destination.droppableId;
    const event = STATUS_TO_EVENT[newStatus];
    if (event) {
      updateStatus({ orderId, event });
    }
  };

  const ordersByStatus = (orders ?? []).reduce((acc, o) => {
    if (!acc[o.status]) acc[o.status] = [];
    acc[o.status].push(o);
    return acc;
  }, {} as Record<string, typeof orders>);

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="grid grid-cols-5 gap-4 p-4">
        {COLUMNS.map((col) => (
          <KanbanColumn key={col.id} title={col.label} count={ordersByStatus[col.id]?.length ?? 0}>
            <Droppable droppableId={col.id}>
              {(provided) => (
                <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-2 min-h-[200px]">
                  {ordersByStatus[col.id]?.map((order, idx) => (
                    <Draggable key={order.id} draggableId={order.id} index={idx}>
                      {(provided) => (
                        <div {...provided.draggableProps} {...provided.dragHandleProps} ref={provided.innerRef}>
                          <KanbanCard order={order} />
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </KanbanColumn>
        ))}
      </div>
    </DragDropContext>
  );
}

const STATUS_TO_EVENT: Record<string, string> = {
  CONFIRMED: 'CONFIRM',
  PREPARING: 'START_PREPARING',
  READY: 'MARK_READY',
  COMPLETED: 'COMPLETE',
  CANCELED: 'CANCEL',
};
```

**Tests:**
- Kanban: shows orders in correct column
- Kanban: drag-and-drop changes status
- Kanban: invalid state-transition blocked
- Kanban: new order via socket appears in PENDING

## Definition of Done

- [ ] Consumer-OrdersList + OrderDetail
- [ ] Producer-Kanban mit Drag-and-Drop
- [ ] State-Machine-Validierung beim DnD
- [ ] Realtime-Updates via Socket
- [ ] Tests: ≥ 75% Coverage
- [ ] All Quality-Gates PASSED
