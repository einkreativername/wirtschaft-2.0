import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { Badge } from '../../components/ui/badge.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import {
  useBetaSignups,
  useUpdateBetaSignup,
  betaSignupsToCsv,
  type BetaSignupStatus,
} from '../../lib/admin.js';

const STATUSES: Array<BetaSignupStatus | ''> = [
  '',
  'PENDING',
  'CONTACTED',
  'CONVERTED',
  'REJECTED',
];

const statusVariant: Record<BetaSignupStatus, 'default' | 'secondary' | 'success' | 'warning'> = {
  PENDING: 'warning',
  CONTACTED: 'default',
  CONVERTED: 'success',
  REJECTED: 'secondary',
};

export function BetaSignupsPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<BetaSignupStatus | ''>('');
  const { data, isLoading } = useBetaSignups({
    q: q.trim() || undefined,
    status: status || undefined,
    limit: 100,
  });
  const update = useUpdateBetaSignup();

  const signups = useMemo(() => data?.signups ?? [], [data?.signups]);

  const csvHref = useMemo(() => {
    if (signups.length === 0) return null;
    const csv = betaSignupsToCsv(signups);
    return `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
  }, [signups]);

  return (
    <div className="container mx-auto px-4 py-8" data-testid="beta-signups-page">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <Link to="/admin" className="hover:text-foreground">
              Admin
            </Link>
            <span>/</span>
            <span>Beta-Signups</span>
          </div>
          <h1 className="text-3xl font-bold">Beta-Signups</h1>
          <p className="text-sm text-muted-foreground mt-1">{data?.total ?? 0} Leads</p>
        </div>
        <div className="flex gap-2">
          {csvHref && (
            <Button asChild variant="outline" data-testid="export-csv">
              <a href={csvHref} download={`beta-signups-${new Date().toISOString().slice(0, 10)}.csv`}>
                CSV Export
              </a>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link to="/admin">← Dashboard</Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <Input
          placeholder="E-Mail suchen…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="max-w-xs"
          data-testid="beta-filter-q"
        />
        <select
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          value={status}
          onChange={(e) => setStatus(e.target.value as BetaSignupStatus | '')}
          data-testid="beta-filter-status"
          aria-label="Status filtern"
        >
          {STATUSES.map((s) => (
            <option key={s || 'all'} value={s}>
              {s || 'Alle Status'}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <Skeleton className="h-48" />
      ) : (
        <div className="overflow-x-auto rounded-lg border" data-testid="beta-table">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="p-3">E-Mail</th>
                <th className="p-3">Name</th>
                <th className="p-3">Interesse</th>
                <th className="p-3">Status</th>
                <th className="p-3">Erstellt</th>
                <th className="p-3 text-right">Aktion</th>
              </tr>
            </thead>
            <tbody>
              {signups.map((s) => (
                <tr key={s.id} className="border-t" data-testid={`beta-row-${s.id}`}>
                  <td className="p-3 font-medium">{s.email}</td>
                  <td className="p-3">{s.name || '—'}</td>
                  <td className="p-3">
                    <Badge variant="outline">{s.roleInterest}</Badge>
                  </td>
                  <td className="p-3">
                    <Badge variant={statusVariant[s.status]}>{s.status}</Badge>
                  </td>
                  <td className="p-3 text-muted-foreground">
                    {new Date(s.createdAt).toLocaleString('de-DE')}
                  </td>
                  <td className="p-3 text-right">
                    <select
                      className="h-9 rounded-md border border-input bg-background px-2 text-xs"
                      value={s.status}
                      disabled={update.isPending}
                      aria-label={`Status für ${s.email}`}
                      data-testid={`beta-status-${s.id}`}
                      onChange={(e) => {
                        const next = e.target.value as BetaSignupStatus;
                        update.mutate(
                          { id: s.id, status: next },
                          {
                            onSuccess: () => toast.success(`${s.email} → ${next}`),
                            onError: () => toast.error('Update fehlgeschlagen'),
                          },
                        );
                      }}
                    >
                      {STATUSES.filter(Boolean).map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
              {signups.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-muted-foreground">
                    Keine Signups.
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
