import { Button } from '../ui/button.js';
import { Badge } from '../ui/badge.js';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card.js';
import type { AdminUser } from '../../lib/admin.js';

interface UserDetailDrawerProps {
  user: AdminUser | null;
  open: boolean;
  onClose: () => void;
  onToggleActive: (user: AdminUser) => void;
  onDelete: (user: AdminUser) => void;
  busy?: boolean;
}

export function UserDetailDrawer({
  user,
  open,
  onClose,
  onToggleActive,
  onDelete,
  busy,
}: UserDetailDrawerProps) {
  if (!open || !user) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label="User-Details"
      data-testid="user-detail-drawer"
      onClick={onClose}
    >
      <Card
        className="h-full w-full max-w-md rounded-none border-l shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <CardHeader className="flex flex-row items-start justify-between gap-2">
          <div>
            <CardTitle className="text-lg">{user.email}</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {[user.firstName, user.lastName].filter(Boolean).join(' ') || 'Kein Name'}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Schließen">
            <span className="material-symbols-outlined">close</span>
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-muted-foreground">ID</dt>
              <dd className="font-medium">{user.id}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Rolle</dt>
              <dd>
                <Badge variant="outline">{user.role}</Badge>
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Status</dt>
              <dd>
                <Badge variant={user.isActive ? 'success' : 'secondary'}>
                  {user.isActive ? 'Aktiv' : 'Inaktiv'}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Onboarded</dt>
              <dd>{user.onboarded ? 'Ja' : 'Nein'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Email verifiziert</dt>
              <dd>{user.emailVerified ? 'Ja' : 'Nein'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Erstellt</dt>
              <dd>{new Date(user.createdAt).toLocaleString('de-DE')}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted-foreground">Letzter Login</dt>
              <dd>
                {user.lastLoginAt
                  ? new Date(user.lastLoginAt).toLocaleString('de-DE')
                  : 'Noch nie'}
              </dd>
            </div>
          </dl>

          <div className="flex flex-col gap-2 pt-4 border-t">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => onToggleActive(user)}
              data-testid="drawer-toggle-active"
            >
              {user.isActive ? 'Deaktivieren' : 'Aktivieren'}
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => onDelete(user)}
              data-testid="drawer-delete"
            >
              Soft-Delete
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
