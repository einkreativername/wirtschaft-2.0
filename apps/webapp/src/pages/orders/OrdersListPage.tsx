import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useOrders, type OrderSummary } from '@/lib/orders';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

const TABS = [
  { value: 'all', label: 'Alle' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Bestätigt' },
  { value: 'PREPARING', label: 'In Vorbereitung' },
  { value: 'READY', label: 'Abholbereit' },
  { value: 'COMPLETED', label: 'Abgeschlossen' },
];

export function OrdersListPage() {
  const [tab, setTab] = useState('all');
  const statusFilter = tab === 'all' ? undefined : tab;
  const { data, isLoading } = useOrders(statusFilter);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Meine Bestellungen</h1>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-6 flex-wrap">
          {TABS.map((t) => (
            <TabsTrigger
              key={t.value}
              value={t.value}
              onClick={() => setTab(t.value)}
            >
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-24" />
          ))}
        </div>
      ) : data?.orders.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <span className="material-symbols-outlined text-6xl mx-auto mb-2 opacity-30 block">shopping_cart</span>
            <p>Keine Bestellungen in dieser Kategorie.</p>
            <Button asChild variant="link" className="mt-2">
              <Link to="/discover">Jetzt entdecken</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3" data-testid="orders-list">
          {data?.orders.map((o: OrderSummary) => (
            <Link key={o.id} to={`/orders/${o.id}`} data-testid={`order-row-${o.id}`}>
              <Card className="cursor-pointer transition-shadow hover:shadow-md">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-muted-foreground">#{o.id.toString().slice(-8)}</p>
                    <p className="font-medium truncate">{o.groupName}</p>
                    <p className="text-sm text-muted-foreground">
                      {o.itemCount} Artikel · {format(new Date(o.createdAt), 'dd.MM.yyyy', { locale: de })}
                    </p>
                  </div>
                  <OrderStatusBadge status={o.status} />
                  <p className="font-bold text-lg w-24 text-right">
                    {(o.totalCents / 100).toFixed(2)} €
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
