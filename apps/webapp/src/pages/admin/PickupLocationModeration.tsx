import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/button.js';
import { Badge } from '../../components/ui/badge.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { useAdminPickups, useSetPickupActive } from '../../lib/admin.js';

export function PickupLocationModeration() {
  const { data, isLoading } = useAdminPickups({ limit: 50 });
  const setActive = useSetPickupActive();

  return (
    <div className="container mx-auto px-4 py-8" data-testid="pickup-moderation">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <Link to="/admin" className="hover:text-foreground">
              Admin
            </Link>
            <span>/</span>
            <span>Abholstandorte</span>
          </div>
          <h1 className="text-3xl font-bold">Pickup-Location-Moderation</h1>
        </div>
        <Button asChild variant="outline">
          <Link to="/admin">← Dashboard</Link>
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-48" />
      ) : (
        <div className="overflow-x-auto rounded-lg border" data-testid="pickup-table">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Group</th>
                <th className="p-3">Adresse</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Aktion</th>
              </tr>
            </thead>
            <tbody>
              {(data?.locations ?? []).map((loc) => (
                <tr key={loc.id} className="border-t" data-testid={`pickup-row-${loc.id}`}>
                  <td className="p-3 font-medium">{loc.name}</td>
                  <td className="p-3 text-muted-foreground">{loc.groupName}</td>
                  <td className="p-3">
                    {loc.addressStreet}, {loc.addressZip} {loc.addressCity}
                  </td>
                  <td className="p-3">
                    <Badge variant={loc.isActive ? 'success' : 'secondary'}>
                      {loc.isActive ? 'Aktiv' : 'Inaktiv'}
                    </Badge>
                  </td>
                  <td className="p-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={setActive.isPending}
                      onClick={() => setActive.mutate({ id: loc.id, isActive: !loc.isActive })}
                      data-testid={`toggle-pickup-${loc.id}`}
                    >
                      {loc.isActive ? 'Deaktivieren' : 'Aktivieren'}
                    </Button>
                  </td>
                </tr>
              ))}
              {(data?.locations ?? []).length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-muted-foreground">
                    Keine Abholstandorte.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
