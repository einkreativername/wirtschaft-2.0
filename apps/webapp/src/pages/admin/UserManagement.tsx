import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { UserTable } from '../../components/admin/UserTable.js';
import { UserDetailDrawer } from '../../components/admin/UserDetailDrawer.js';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { ApiError } from '../../lib/api.js';
import {
  useAdminUsers,
  useUpdateAdminUser,
  useDeleteAdminUser,
  useBulkSetActive,
  type AdminUser,
} from '../../lib/admin.js';

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback;
}

const ROLES = ['', 'CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN'] as const;

export function UserManagement() {
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'true' | 'false'>('all');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [detailId, setDetailId] = useState<number | null>(null);

  const params = useMemo(
    () => ({
      q: q.trim() || undefined,
      role: role || undefined,
      isActive: activeFilter === 'all' ? undefined : activeFilter === 'true',
      limit: 50,
      sortBy: 'createdAt' as const,
      sortDir: 'desc' as const,
    }),
    [q, role, activeFilter],
  );

  const { data, isLoading } = useAdminUsers(params);
  const updateUser = useUpdateAdminUser();
  const deleteUser = useDeleteAdminUser();
  const bulk = useBulkSetActive();

  const users = data?.users ?? [];
  const detail = detailId !== null ? (users.find((u) => u.id === detailId) ?? null) : null;

  const toggle = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (users.every((u) => selected.has(u.id))) {
      setSelected(new Set());
    } else {
      setSelected(new Set(users.map((u) => u.id)));
    }
  };

  const setActive = (user: AdminUser, isActive: boolean) => {
    updateUser.mutate(
      { id: user.id, isActive },
      {
        onError: (err) =>
          toast.error(errorMessage(err, `${user.email} konnte nicht aktualisiert werden`)),
      },
    );
  };

  const handleDelete = (user: AdminUser) => {
    if (!window.confirm(`User ${user.email} soft-deleten?`)) return;
    deleteUser.mutate(user.id, {
      onSuccess: () => setDetailId(null),
      onError: (err) => toast.error(errorMessage(err, `${user.email} konnte nicht gelöscht werden`)),
    });
  };

  const bulkAction = (isActive: boolean) => {
    if (selected.size === 0) return;
    bulk.mutate(
      { userIds: [...selected], isActive },
      {
        onSuccess: () => setSelected(new Set()),
        onError: (err) => toast.error(errorMessage(err, 'Bulk-Aktion fehlgeschlagen')),
      },
    );
  };

  return (
    <div className="container mx-auto px-4 py-8" data-testid="user-management">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <Link to="/admin" className="hover:text-foreground">
              Admin
            </Link>
            <span>/</span>
            <span>Users</span>
          </div>
          <h1 className="text-3xl font-bold">User-Management</h1>
        </div>
        <Button asChild variant="outline">
          <Link to="/admin">← Dashboard</Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-3 mb-4" data-testid="user-filters">
        <Input
          placeholder="Suche Email / Name…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="max-w-xs"
          data-testid="filter-q"
        />
        <select
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          data-testid="filter-role"
          aria-label="Rolle filtern"
        >
          {ROLES.map((r) => (
            <option key={r || 'all'} value={r}>
              {r || 'Alle Rollen'}
            </option>
          ))}
        </select>
        <select
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          value={activeFilter}
          onChange={(e) => setActiveFilter(e.target.value as 'all' | 'true' | 'false')}
          data-testid="filter-active"
          aria-label="Status filtern"
        >
          <option value="all">Alle Status</option>
          <option value="true">Aktiv</option>
          <option value="false">Inaktiv</option>
        </select>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <Button
          size="sm"
          variant="outline"
          disabled={selected.size === 0 || bulk.isPending}
          onClick={() => bulkAction(true)}
          data-testid="bulk-activate"
        >
          Aktivieren ({selected.size})
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={selected.size === 0 || bulk.isPending}
          onClick={() => bulkAction(false)}
          data-testid="bulk-deactivate"
        >
          Deaktivieren ({selected.size})
        </Button>
        <span className="text-sm text-muted-foreground self-center ml-auto">
          {data?.total ?? 0} User
        </span>
      </div>

      {isLoading ? (
        <Skeleton className="h-64" />
      ) : (
        <UserTable
          users={users}
          selected={selected}
          onToggle={toggle}
          onToggleAll={toggleAll}
          onView={(u) => setDetailId(u.id)}
          onDeactivate={(u) => setActive(u, false)}
          onActivate={(u) => setActive(u, true)}
        />
      )}

      <UserDetailDrawer
        user={detail}
        open={!!detail}
        onClose={() => setDetailId(null)}
        onToggleActive={(u) => setActive(u, !u.isActive)}
        onDelete={handleDelete}
        busy={updateUser.isPending || deleteUser.isPending}
      />
    </div>
  );
}
