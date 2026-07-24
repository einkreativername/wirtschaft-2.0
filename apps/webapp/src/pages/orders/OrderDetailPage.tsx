import { useParams, Link } from 'react-router-dom';
import { useOrder, useCancelOrder } from '@/lib/orders';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const orderId = Number(id);
  const { data: order, isLoading } = useOrder(orderId);
  const cancelOrder = useCancelOrder();

  if (isLoading) {
    return <div className="container py-8"><Skeleton className="h-96" /></div>;
  }
  if (!order) {
    return (
      <div className="container py-8 text-center">
        <p className="text-muted-foreground mb-4">Bestellung nicht gefunden.</p>
        <Button asChild variant="outline"><Link to="/orders">Zurück zu Bestellungen</Link></Button>
      </div>
    );
  }

  const canCancel = ['PENDING', 'CONFIRMED'].includes(order.status);
  // Status-History (Welle 7 Plan 04): prefer statusHistory from API, fallback to legacy fields
  const statusHistory = (order as any).statusHistory as Array<{ status: string; event: string; createdAt: string }> | undefined;
  const timeline = statusHistory && statusHistory.length > 0
    ? statusHistory.map((h) => ({ status: h.status, at: h.createdAt }))
    : [
        { status: 'PENDING', at: order.createdAt },
        order.confirmedAt ? { status: 'CONFIRMED', at: order.confirmedAt } : null,
        order.completedAt ? { status: 'COMPLETED', at: order.completedAt } : null,
        order.canceledAt ? { status: 'CANCELED', at: order.canceledAt } : null,
      ].filter(Boolean) as Array<{ status: string; at: string }>;

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <Link to="/orders" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center mb-4">
        <span className="material-symbols-outlined text-base mr-1">arrow_back</span>
        Zurück zu Bestellungen
      </Link>

      <div className="flex items-center gap-4 mb-6" data-testid="order-header">
        <h1 className="text-2xl font-bold">Bestellung #{order.id.toString().slice(-8)}</h1>
        <OrderStatusBadge status={order.status} />
      </div>

      <Card className="mb-6">
        <CardContent className="pt-6">
          <h2 className="font-semibold mb-3">Verlauf</h2>
          <ol className="space-y-3" data-testid="order-timeline">
            {timeline.map((entry) => (
              <li key={entry.status} className="flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-primary" />
                <OrderStatusBadge status={entry.status} />
                <time className="text-sm text-muted-foreground">
                  {format(new Date(entry.at), 'dd.MM.yyyy HH:mm', { locale: de })}
                </time>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardContent className="pt-6">
          <h2 className="font-semibold mb-3">Artikel</h2>
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between py-2" data-testid={`order-item-${item.id}`}>
              <span>{item.quantity}× {item.productName}</span>
              <span>{(item.totalCents / 100).toFixed(2)} €</span>
            </div>
          ))}
          <hr className="my-3" />
          <div className="flex justify-between text-sm">
            <span>Zwischensumme</span>
            <span>{(order.subtotalCents / 100).toFixed(2)} €</span>
          </div>
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Plattform-Gebühr (5%)</span>
            <span>{(order.platformFeeCents / 100).toFixed(2)} €</span>
          </div>
          <hr className="my-3" />
          <div className="flex justify-between font-bold text-lg" data-testid="order-total">
            <span>Gesamt</span>
            <span>{(order.totalCents / 100).toFixed(2)} €</span>
          </div>
        </CardContent>
      </Card>

      <Card className="mb-6">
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
        <Button
          variant="destructive"
          onClick={() => {
            if (confirm('Bestellung wirklich stornieren?')) cancelOrder.mutate(order.id);
          }}
          data-testid="cancel-order-button"
        >
          Bestellung stornieren
        </Button>
      )}
    </div>
  );
}
