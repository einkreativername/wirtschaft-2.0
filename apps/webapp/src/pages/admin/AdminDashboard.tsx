import { Link } from 'react-router-dom';
import { PlatformStats } from '../../components/admin/PlatformStats.js';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card.js';
import { Button } from '../../components/ui/button.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { usePlatformStats, useAdminActivity, useAdminGroups, useVerifyGroup } from '../../lib/admin.js';

export function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = usePlatformStats();
  const { data: activityData, isLoading: activityLoading } = useAdminActivity(12);
  const { data: pendingGroups } = useAdminGroups({ verified: false, limit: 5 });
  const verify = useVerifyGroup();

  return (
    <div className="container mx-auto px-4 py-8" data-testid="admin-dashboard">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Admin-Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Platform-Übersicht und Quick-Actions
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" data-testid="nav-users">
            <Link to="/admin/users">
              <span className="material-symbols-outlined text-base mr-1">manage_accounts</span>
              Users
            </Link>
          </Button>
          <Button asChild variant="outline" data-testid="nav-edge-nodes">
            <Link to="/admin/edge-nodes">
              <span className="material-symbols-outlined text-base mr-1">sensors</span>
              Edge-Nodes
            </Link>
          </Button>
          <Button asChild variant="outline" data-testid="nav-audit-log">
            <Link to="/admin/audit-log">
              <span className="material-symbols-outlined text-base mr-1">history</span>
              Audit-Log
            </Link>
          </Button>
          <Button asChild variant="outline" data-testid="nav-analytics">
            <Link to="/admin/analytics">
              <span className="material-symbols-outlined text-base mr-1">monitoring</span>
              Analytics
            </Link>
          </Button>
          <Button asChild variant="outline" data-testid="nav-verifications">
            <Link to="/admin/verifications">
              <span className="material-symbols-outlined text-base mr-1">verified_user</span>
              Verifizierungen
            </Link>
          </Button>
          <Button asChild variant="outline" data-testid="nav-products">
            <Link to="/admin/products">
              <span className="material-symbols-outlined text-base mr-1">inventory_2</span>
              Produkte
            </Link>
          </Button>
          <Button asChild variant="outline" data-testid="nav-pickups">
            <Link to="/admin/pickup-locations">
              <span className="material-symbols-outlined text-base mr-1">storefront</span>
              Abholung
            </Link>
          </Button>
          <Button asChild variant="outline" data-testid="nav-beta">
            <Link to="/admin/beta-signups">
              <span className="material-symbols-outlined text-base mr-1">science</span>
              Beta-Signups
            </Link>
          </Button>
          <Button asChild variant="outline" data-testid="nav-municipal">
            <Link to="/municipal">
              <span className="material-symbols-outlined text-base mr-1">account_balance</span>
              Municipal
            </Link>
          </Button>
          <Button asChild variant="outline" data-testid="nav-media">
            <Link to="/admin/media">
              <span className="material-symbols-outlined text-base mr-1">photo_library</span>
              Media
            </Link>
          </Button>
          <Button asChild variant="outline" data-testid="nav-settings">
            <Link to="/admin/settings">
              <span className="material-symbols-outlined text-base mr-1">settings</span>
              Settings
            </Link>
          </Button>
        </div>
      </div>

      <PlatformStats stats={stats} isLoading={statsLoading} />

      <div className="grid lg:grid-cols-2 gap-6 mt-8">
        <Card>
          <CardHeader>
            <CardTitle>Letzte Aktivität</CardTitle>
          </CardHeader>
          <CardContent>
            {activityLoading ? (
              <Skeleton className="h-40" />
            ) : activityData?.activity && activityData.activity.length > 0 ? (
              <ul className="space-y-3" data-testid="activity-feed">
                {activityData.activity.map((item) => (
                  <li
                    key={`${item.type}-${item.id}-${item.createdAt}`}
                    className="flex items-start gap-3 text-sm"
                  >
                    <span className="material-symbols-outlined text-muted-foreground text-base mt-0.5">
                      {item.type === 'order_created'
                        ? 'shopping_bag'
                        : item.type === 'group_created'
                          ? 'storefront'
                          : 'person_add'}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="truncate">{item.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(item.createdAt).toLocaleString('de-DE')}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Noch keine Aktivität.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Offene Verifizierungen</CardTitle>
            <span className="text-sm text-muted-foreground">
              {stats?.pendingVerifications ?? 0} offen
            </span>
          </CardHeader>
          <CardContent className="space-y-3" data-testid="pending-verifications">
            {pendingGroups?.groups && pendingGroups.groups.length > 0 ? (
              pendingGroups.groups.map((g) => (
                <div
                  key={g.id}
                  className="flex items-center justify-between gap-2 border rounded-md p-3"
                  data-testid={`pending-group-${g.id}`}
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate">{g.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {g.type} · {g.subcategory ?? '—'}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    disabled={verify.isPending}
                    onClick={() => verify.mutate({ id: g.id, isVerified: true })}
                    data-testid={`verify-group-${g.id}`}
                  >
                    Verifizieren
                  </Button>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">Keine offenen Verifizierungen.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Quick-Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild variant="outline" data-testid="qa-users">
            <Link to="/admin/users">User verwalten</Link>
          </Button>
          <Button asChild variant="outline" data-testid="qa-verifications">
            <Link to="/admin/verifications">Producer verifizieren</Link>
          </Button>
          <Button asChild variant="outline" data-testid="qa-products">
            <Link to="/admin/products">Produkte moderieren</Link>
          </Button>
          <Button asChild variant="outline" data-testid="qa-search">
            <Link to="/search">Suche öffnen</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
