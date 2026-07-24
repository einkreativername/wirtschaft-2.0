import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { Badge } from '../../components/ui/badge.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import {
  useAdminProducts,
  useSetProductActive,
  useDeleteAdminProduct,
} from '../../lib/admin.js';

export function ProductModeration() {
  const [q, setQ] = useState('');
  const { data, isLoading } = useAdminProducts({ q: q || undefined, limit: 50 });
  const setActive = useSetProductActive();
  const del = useDeleteAdminProduct();

  return (
    <div className="container mx-auto px-4 py-8" data-testid="product-moderation">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <Link to="/admin" className="hover:text-foreground">
              Admin
            </Link>
            <span>/</span>
            <span>Produkte</span>
          </div>
          <h1 className="text-3xl font-bold">Produkt-Moderation</h1>
        </div>
        <Button asChild variant="outline">
          <Link to="/admin">← Dashboard</Link>
        </Button>
      </div>

      <Input
        placeholder="Produkt suchen…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="max-w-sm mb-4"
        data-testid="product-search"
      />

      {isLoading ? (
        <Skeleton className="h-48" />
      ) : (
        <div className="overflow-x-auto rounded-lg border" data-testid="product-table">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Group</th>
                <th className="p-3">Kategorie</th>
                <th className="p-3">Preis</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Aktionen</th>
              </tr>
            </thead>
            <tbody>
              {(data?.products ?? []).map((p) => (
                <tr key={p.id} className="border-t" data-testid={`product-row-${p.id}`}>
                  <td className="p-3 font-medium">{p.name}</td>
                  <td className="p-3 text-muted-foreground">{p.groupName}</td>
                  <td className="p-3">{p.category}</td>
                  <td className="p-3">{(p.priceCents / 100).toFixed(2)} €</td>
                  <td className="p-3">
                    <Badge variant={p.isActive ? 'success' : 'secondary'}>
                      {p.isActive ? 'Sichtbar' : 'Versteckt'}
                    </Badge>
                  </td>
                  <td className="p-3 text-right space-x-1">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={setActive.isPending}
                      onClick={() => setActive.mutate({ id: p.id, isActive: !p.isActive })}
                      data-testid={`toggle-product-${p.id}`}
                    >
                      {p.isActive ? 'Verstecken' : 'Einblenden'}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={del.isPending}
                      onClick={() => {
                        if (window.confirm(`Produkt „${p.name}“ soft-deleten?`)) {
                          del.mutate(p.id);
                        }
                      }}
                      data-testid={`delete-product-${p.id}`}
                    >
                      Löschen
                    </Button>
                  </td>
                </tr>
              ))}
              {(data?.products ?? []).length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-muted-foreground">
                    Keine Produkte.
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
