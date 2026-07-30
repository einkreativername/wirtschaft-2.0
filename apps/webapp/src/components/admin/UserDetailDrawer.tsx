import { useState } from 'react';
import { Button } from '../ui/button.js';
import { Input } from '../ui/input.js';
import { Badge } from '../ui/badge.js';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card.js';
import { useSetUserStatus, useUpdateAdminUser, useAuditLog, type AdminUser, type UserStatus } from '../../lib/admin.js';
import { ApiError } from '../../lib/api.js';

interface UserDetailDrawerProps {
  user: AdminUser | null;
  open: boolean;
  onClose: () => void;
  onToggleActive: (user: AdminUser) => void;
  onDelete: (user: AdminUser) => void;
  busy?: boolean;
}

const ROLES = ['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN'] as const;
const STATUSES: UserStatus[] = ['PENDING', 'ACTIVE', 'SUSPENDED', 'ARCHIVED'];

export function UserDetailDrawer({
  user,
  open,
  onClose,
  onToggleActive,
  onDelete,
  busy,
}: UserDetailDrawerProps) {
  const [editing, setEditing] = useState(false);
  const [roleDraft, setRoleDraft] = useState<string>('');
  const [statusDraft, setStatusDraft] = useState<UserStatus>('ACTIVE');
  const [statusReason, setStatusReason] = useState('');

  const updateUser = useUpdateAdminUser();
  const setStatus = useSetUserStatus();
  const { data: audit, isLoading: auditLoading } = useAuditLog({
    targetType: 'user',
    targetId: user ? String(user.id) : undefined,
    limit: 20,
  });

  if (!open || !user) return null;

  function startEdit() {
    setRoleDraft(user?.role ?? 'CONSUMER');
    setStatusDraft('ACTIVE');
    setStatusReason('');
    setEditing(true);
  }

  async function saveRole() {
    if (!user || roleDraft === user.role) return;
    try {
      await updateUser.mutateAsync({ id: user.id, role: roleDraft as AdminUser['role'] });
    } catch (err) {
      console.error('Failed to update role', err);
    }
  }

  async function applyStatus(to: UserStatus) {
    if (!user) return;
    try {
      await setStatus.mutateAsync({
        id: user.id,
        to,
        reason: statusReason.trim() || undefined,
      });
      setStatusReason('');
      setEditing(false);
    } catch (err) {
      console.error('Failed to set status', err);
    }
  }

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
        className="h-full w-full max-w-lg overflow-y-auto rounded-none border-l shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <CardHeader className="flex flex-row items-start justify-between gap-2 sticky top-0 bg-card z-10 border-b">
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

          {!editing && (
            <div className="flex flex-col gap-2 pt-4 border-t">
              <Button
                variant="outline"
                disabled={busy}
                onClick={startEdit}
                data-testid="drawer-start-edit"
              >
                <span className="material-symbols-outlined mr-1 text-base">edit</span>
                Rolle / Status bearbeiten
              </Button>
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
          )}

          {editing && (
            <div className="space-y-4 pt-4 border-t" data-testid="drawer-edit-panel">
              <div>
                <label className="text-xs font-semibold text-muted-foreground" htmlFor="role-select">
                  Rolle
                </label>
                <select
                  id="role-select"
                  className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={roleDraft}
                  onChange={(e) => setRoleDraft(e.target.value)}
                  data-testid="drawer-role-select"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  className="mt-2"
                  disabled={updateUser.isPending || roleDraft === user.role}
                  onClick={saveRole}
                  data-testid="drawer-save-role"
                >
                  {updateUser.isPending ? 'Speichere…' : 'Rolle speichern'}
                </Button>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-muted-foreground" htmlFor="status-select">
                  Status setzen
                </label>
                <Input
                  id="status-reason"
                  placeholder="Grund (optional)"
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  data-testid="drawer-status-reason"
                />
                <div className="flex flex-wrap gap-2">
                  {STATUSES.map((s) => (
                    <Button
                      key={s}
                      size="sm"
                      variant="outline"
                      disabled={setStatus.isPending}
                      onClick={() => {
                        setStatusDraft(s);
                        void applyStatus(s);
                      }}
                      data-testid={`drawer-status-${s}`}
                    >
                      {s}
                    </Button>
                  ))}
                </div>
              </div>

              <Button variant="ghost" onClick={() => setEditing(false)}>
                Abbrechen
              </Button>
            </div>
          )}

          <div className="pt-4 border-t" data-testid="drawer-audit-trail">
            <h3 className="text-sm font-semibold mb-2">Audit-Trail</h3>
            {auditLoading && <p className="text-xs text-muted-foreground">Lade…</p>}
            {!auditLoading && (audit?.entries.length ?? 0) === 0 && (
              <p className="text-xs text-muted-foreground">Keine Aktionen protokolliert.</p>
            )}
            <ul className="space-y-1.5 text-xs">
              {audit?.entries.map((e) => (
                <li key={e.id} className="flex flex-col gap-0.5 border-l-2 border-primary/40 pl-2">
                  <span className="font-mono text-foreground">{e.action}</span>
                  <span className="text-muted-foreground">
                    {new Date(e.createdAt).toLocaleString('de-DE')} · {e.actorEmail ?? 'system'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export { ApiError };
