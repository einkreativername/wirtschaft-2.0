import { Badge } from '../ui/badge.js';
import { Button } from '../ui/button.js';
import type { AdminUser } from '../../lib/admin.js';

interface UserTableProps {
  users: AdminUser[];
  selected: Set<number>;
  onToggle: (id: number) => void;
  onToggleAll: () => void;
  onView: (user: AdminUser) => void;
  onDeactivate: (user: AdminUser) => void;
  onActivate: (user: AdminUser) => void;
}

export function UserTable({
  users,
  selected,
  onToggle,
  onToggleAll,
  onView,
  onDeactivate,
  onActivate,
}: UserTableProps) {
  const allSelected = users.length > 0 && users.every((u) => selected.has(u.id));

  return (
    <div className="overflow-x-auto rounded-lg border" data-testid="user-table">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left">
          <tr>
            <th className="p-3 w-10">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={onToggleAll}
                aria-label="Alle auswählen"
                data-testid="select-all"
              />
            </th>
            <th className="p-3 font-medium">Email</th>
            <th className="p-3 font-medium">Name</th>
            <th className="p-3 font-medium">Rolle</th>
            <th className="p-3 font-medium">Status</th>
            <th className="p-3 font-medium">Erstellt</th>
            <th className="p-3 font-medium text-right">Aktionen</th>
          </tr>
        </thead>
        <tbody>
          {users.length === 0 ? (
            <tr>
              <td colSpan={7} className="p-6 text-center text-muted-foreground">
                Keine User gefunden.
              </td>
            </tr>
          ) : (
            users.map((u) => (
              <tr key={u.id} className="border-t hover:bg-muted/30" data-testid={`user-row-${u.id}`}>
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={selected.has(u.id)}
                    onChange={() => onToggle(u.id)}
                    aria-label={`User ${u.email} auswählen`}
                  />
                </td>
                <td className="p-3 font-medium">{u.email}</td>
                <td className="p-3">
                  {[u.firstName, u.lastName].filter(Boolean).join(' ') || '—'}
                </td>
                <td className="p-3">
                  <Badge variant="outline">{u.role}</Badge>
                </td>
                <td className="p-3">
                  <Badge variant={u.isActive ? 'success' : 'secondary'}>
                    {u.isActive ? 'Aktiv' : 'Inaktiv'}
                  </Badge>
                  {!u.onboarded && (
                    <Badge variant="warning" className="ml-1">
                      Onboarding
                    </Badge>
                  )}
                </td>
                <td className="p-3 text-muted-foreground">
                  {new Date(u.createdAt).toLocaleDateString('de-DE')}
                </td>
                <td className="p-3 text-right space-x-1">
                  <Button size="sm" variant="ghost" onClick={() => onView(u)} data-testid={`view-${u.id}`}>
                    Details
                  </Button>
                  {u.isActive ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onDeactivate(u)}
                      data-testid={`deactivate-${u.id}`}
                    >
                      Deaktivieren
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onActivate(u)}
                      data-testid={`activate-${u.id}`}
                    >
                      Aktivieren
                    </Button>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
