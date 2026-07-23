import { useParams } from 'react-router-dom';
import { DndContext, useDraggable, useDroppable, type DragEndEvent } from '@dnd-kit/core';
import { useProducerOrders, useUpdateOrderStatus, type ProducerOrderSummary } from '@/lib/orders';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';
import { cn } from '@/lib/cn';

const COLUMNS = [
  { id: 'PENDING', label: 'Neu' },
  { id: 'CONFIRMED', label: 'Bestätigt' },
  { id: 'PREPARING', label: 'In Vorbereitung' },
  { id: 'READY', label: 'Abholbereit' },
  { id: 'COMPLETED', label: 'Abgeschlossen' },
] as const;

const STATUS_TO_EVENT: Record<string, 'CONFIRM' | 'START_PREPARING' | 'MARK_READY' | 'COMPLETE'> = {
  CONFIRMED: 'CONFIRM',
  PREPARING: 'START_PREPARING',
  READY: 'MARK_READY',
  COMPLETED: 'COMPLETE',
};

export function ProducerOrdersKanbanPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const groupIdNum = Number(groupId);
  const { data, isLoading } = useProducerOrders(groupIdNum);
  const updateStatus = useUpdateOrderStatus();

  const onDragEnd = (event: DragEndEvent) => {
    const orderId = Number(event.active.id);
    const newStatus = String(event.over?.id);
    const eventType = STATUS_TO_EVENT[newStatus];
    if (eventType) updateStatus.mutate({ orderId, event: eventType });
  };

  if (isLoading) {
    return <div className="container py-8"><Skeleton className="h-screen" /></div>;
  }

  const ordersByStatus = (data?.orders ?? []).reduce<Record<string, ProducerOrderSummary[]>>((acc, o) => {
    (acc[o.status] = acc[o.status] || []).push(o);
    return acc;
  }, {});

  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-6">Bestellungen</h1>
      <DndContext onDragEnd={onDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4" data-testid="kanban-board">
          {COLUMNS.map((col) => (
            <KanbanColumn
              key={col.id}
              id={col.id}
              title={col.label}
              count={ordersByStatus[col.id]?.length ?? 0}
            >
              {(ordersByStatus[col.id] ?? []).map((o) => (
                <KanbanCard key={o.id} order={o} />
              ))}
            </KanbanColumn>
          ))}
        </div>
      </DndContext>
    </div>
  );
}

function KanbanColumn({ id, title, count, children }: { id: string; title: string; count: number; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      data-testid={`kanban-column-${id}`}
      className={cn(
        'flex-shrink-0 w-72 bg-muted/30 rounded-lg p-3',
        isOver && 'ring-2 ring-primary'
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold">{title}</h2>
        <span className="text-sm text-muted-foreground" data-testid={`kanban-count-${id}`}>{count}</span>
      </div>
      <div className="space-y-2 min-h-[100px]">{children}</div>
    </div>
  );
}

function KanbanCard({ order }: { order: ProducerOrderSummary }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: order.id });
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: isDragging ? 50 : undefined }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      data-testid={`kanban-card-${order.id}`}
    >
      <Card className={cn('cursor-grab active:cursor-grabbing', isDragging && 'opacity-50')}>
        <CardContent className="p-3 space-y-2">
          <p className="text-sm font-medium truncate">{order.consumerName || 'Kunde'}</p>
          <p className="text-xs text-muted-foreground">
            {order.itemCount} Artikel · {(order.totalCents / 100).toFixed(2)} €
          </p>
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">#{order.id.toString().slice(-8)}</p>
            <p className="text-xs text-muted-foreground">
              {format(new Date(order.createdAt), 'dd.MM HH:mm', { locale: de })}
            </p>
          </div>
          <OrderStatusBadge status={order.status as Parameters<typeof OrderStatusBadge>[0]["status"]} />
        </CardContent>
      </Card>
    </div>
  );
}
