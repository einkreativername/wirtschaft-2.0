import { useParams, Link } from 'react-router-dom';
import { useGroup, useGroupStats, useGroupProducts } from '@/lib/groups';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export function GroupDashboard() {
  const { groupId } = useParams<{ groupId: string }>();
  const { data: group, isLoading: gLoading } = useGroup(groupId!);
  const { data: stats } = useGroupStats(groupId!);
  const { data: productsData } = useGroupProducts(groupId!);

  if (gLoading) {
    return <div className="container py-8"><Skeleton className="h-96" /></div>;
  }
  if (!group) {
    return (
      <div className="container py-8 text-center">
        <p className="text-muted-foreground mb-4">Group nicht gefunden.</p>
        <Button asChild variant="outline"><Link to="/discover">Zurück</Link></Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6" data-testid="group-dashboard-header">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            {group.name}
            {group.isVerified && <span className="material-symbols-outlined text-primary">verified</span>}
          </h1>
          <p className="text-sm text-muted-foreground">
            {group.type} · {group.subcategory ?? '—'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild><Link to={`/groups/${groupId}/products`}><span className="material-symbols-outlined text-base mr-1">add</span>Produkte</Link></Button>
          <Button asChild variant="outline"><Link to={`/groups/${groupId}/orders`}>Bestellungen</Link></Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon="euro" title="Umsatz (30 Tage)" value={`${((stats?.revenue30dCents ?? 0) / 100).toFixed(2)} €`} testId="stat-revenue" />
        <StatCard icon="shopping_cart" title="Bestellungen" value={String(stats?.orderCount30d ?? 0)} testId="stat-orders" />
        <StatCard icon="inventory_2" title="Produkte" value={String(stats?.productCount ?? productsData?.products.length ?? 0)} testId="stat-products" />
        <StatCard icon="groups" title="Kunden" value={String(stats?.customerCount ?? 0)} testId="stat-customers" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Top-Produkte (30 Tage)</CardTitle>
          </CardHeader>
          <CardContent>
            {stats?.topProducts && stats.topProducts.length > 0 ? (
              <ol className="space-y-2" data-testid="top-products">
                {stats.topProducts.map((p, i) => (
                  <li key={p.productId} className="flex justify-between items-center">
                    <span>{i + 1}. {p.productName}</span>
                    <span className="text-sm text-muted-foreground">{(p.revenueCents / 100).toFixed(2)} €</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">Noch keine Verkäufe.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick-Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button asChild variant="outline" className="w-full justify-start" data-testid="action-members">
              <Link to={`/groups/${groupId}/members`}><span className="material-symbols-outlined text-base mr-2">group</span>Mitglieder verwalten</Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-start" data-testid="action-pickup">
              <Link to={`/groups/${groupId}/pickup-locations`}><span className="material-symbols-outlined text-base mr-2">storefront</span>Abholstandorte</Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-start" data-testid="action-settings">
              <Link to={`/groups/${groupId}/settings`}><span className="material-symbols-outlined text-base mr-2">settings</span>Group-Einstellungen</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ icon, title, value, testId }: { icon: string; title: string; value: string; testId: string }) {
  return (
    <Card data-testid={testId}>
      <CardContent className="pt-6">
        <span className="material-symbols-outlined text-muted-foreground text-xl mb-2 block">{icon}</span>
        <p className="text-sm text-muted-foreground">{title}</p>
        <p className="text-2xl font-bold">{value}</p>
      </CardContent>
    </Card>
  );
}
