/**
 * AuditLog — Admin-Page (Welle 11 #11-3)
 *
 * Filter-Form + Pagination + Tabelle + CSV-Export.
 * DSGVO Art. 15 — Auskunftsrecht über alle Admin-Aktionen.
 */
import { useMemo, useState } from 'react';
import { useAuditLog, type ListAuditParams } from '../../lib/admin.js';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card.js';
import { Button } from '../../components/ui/button.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { Input } from '../../components/ui/input.js';
import { Badge } from '../../components/ui/badge.js';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

const PAGE_SIZE = 50;
const MAX_OFFSET = 10_000; // Hard-Cap analog zum CSV-Export

export function AuditLogPage() {
  const [filter, setFilter] = useState<ListAuditParams>({});
  const [offset, setOffset] = useState(0);
  const queryParams: ListAuditParams = { ...filter, limit: PAGE_SIZE, offset };
  const { data, isLoading } = useAuditLog(queryParams);

  const entries = data?.entries ?? [];
  const total = data?.total ?? 0;
  const pageStart = total === 0 ? 0 : offset + 1;
  const pageEnd = Math.min(offset + PAGE_SIZE, total);
  const canPrev = offset > 0;
  const canNext = offset + PAGE_SIZE < total && offset + PAGE_SIZE < MAX_OFFSET;

  const csvUrl = useMemo(() => {
    const sp = new URLSearchParams();
    if (filter.actorId) sp.set('actorId', String(filter.actorId));
    if (filter.action) sp.set('action', filter.action);
    if (filter.targetType) sp.set('targetType', filter.targetType);
    if (filter.targetId) sp.set('targetId', filter.targetId);
    if (filter.since) sp.set('since', filter.since.toISOString());
    if (filter.until) sp.set('until', filter.until.toISOString());
    const qs = sp.toString();
    // Use same baseURL as API (VITE_API_BASE or fallback to relative)
    const apiBase = (import.meta.env['VITE_API_BASE'] as string | undefined) ?? '';
    return `${apiBase}/admin/audit-log/export.csv${qs ? `?${qs}` : ''}`;
  }, [filter]);

  function setField<K extends keyof ListAuditParams>(key: K, value: ListAuditParams[K] | string) {
    const parsed = typeof value === 'string' && value !== '' ? parseValue(key, value) : undefined;
    setFilter((f) => ({ ...f, [key]: parsed }));
    setOffset(0);
  }

  return (
    <div className="container mx-auto px-4 py-8" data-testid="admin-audit-log">
      <div className="mb-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
          <a href="/admin" className="hover:text-foreground">Admin</a>
          <span>/</span>
          <span>Audit-Log</span>
        </div>
        <h1 className="text-3xl font-bold">Audit-Log</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Alle Admin-Aktionen (DSGVO Art. 15 — Auskunftsrecht)
        </p>
      </div>

      {/* Filter */}
      <Card className="mb-4">
        <CardHeader>
          <CardTitle>Filter</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-muted-foreground" htmlFor="audit-action">Action</label>
              <Input
                id="audit-action"
                value={filter.action ?? ''}
                onChange={(e) => setField('action', e.target.value)}
                placeholder="z.B. user.status.update"
                data-testid="audit-filter-action"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground" htmlFor="audit-targetType">Target-Type</label>
              <Input
                id="audit-targetType"
                value={filter.targetType ?? ''}
                onChange={(e) => setField('targetType', e.target.value)}
                placeholder="z.B. user, group, pilot_region"
                data-testid="audit-filter-targetType"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground" htmlFor="audit-targetId">Target-ID</label>
              <Input
                id="audit-targetId"
                value={filter.targetId ?? ''}
                onChange={(e) => setField('targetId', e.target.value)}
                placeholder="z.B. 42"
                data-testid="audit-filter-targetId"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground" htmlFor="audit-actorId">Actor-ID</label>
              <Input
                id="audit-actorId"
                value={filter.actorId ?? ''}
                onChange={(e) => setField('actorId', e.target.value)}
                placeholder="z.B. 7"
                data-testid="audit-filter-actorId"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground" htmlFor="audit-since">Von (ISO)</label>
              <Input
                id="audit-since"
                type="datetime-local"
                value={filter.since ? toLocalInput(filter.since) : ''}
                onChange={(e) => setField('since', e.target.value)}
                data-testid="audit-filter-since"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground" htmlFor="audit-until">Bis (ISO)</label>
              <Input
                id="audit-until"
                type="datetime-local"
                value={filter.until ? toLocalInput(filter.until) : ''}
                onChange={(e) => setField('until', e.target.value)}
                data-testid="audit-filter-until"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setFilter({});
                setOffset(0);
              }}
              data-testid="audit-filter-reset"
            >
              Zurücksetzen
            </Button>
            <a
              href={csvUrl}
              download
              className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 text-sm font-medium transition-colors"
              data-testid="audit-export-csv"
            >
              <span className="material-symbols-outlined text-base mr-1">download</span>
              CSV-Export
            </a>
            <span className="text-xs text-muted-foreground self-center ml-auto" data-testid="audit-total">
              {total} {total === 1 ? 'Eintrag' : 'Einträge'} insgesamt
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Tabelle */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center" data-testid="audit-empty">
              Keine Audit-Einträge für die gewählten Filter.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-2 px-4">Zeit</th>
                    <th className="py-2 px-4">Actor</th>
                    <th className="py-2 px-4">Action</th>
                    <th className="py-2 px-4">Target</th>
                    <th className="py-2 px-4">IP</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e) => (
                    <tr
                      key={e.id}
                      className="border-b last:border-0 hover:bg-muted/30"
                      data-testid={`audit-row-${e.id}`}
                    >
                      <td className="py-2 px-4 text-xs whitespace-nowrap">
                        {format(new Date(e.createdAt), 'dd.MM.yyyy HH:mm:ss', { locale: de })}
                      </td>
                      <td className="py-2 px-4">
                        <span className="text-xs">
                          {e.actorEmail ?? <span className="text-muted-foreground italic">system</span>}
                        </span>
                      </td>
                      <td className="py-2 px-4">
                        <Badge variant="outline" className="text-xs">
                          {e.action}
                        </Badge>
                      </td>
                      <td className="py-2 px-4 text-xs">
                        {e.targetType}#{e.targetId ?? '—'}
                      </td>
                      <td className="py-2 px-4 text-xs text-muted-foreground">
                        {e.ipAddress ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-4 text-sm">
        <span className="text-muted-foreground">
          {pageStart}–{pageEnd} von {total}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
            disabled={!canPrev}
            data-testid="audit-prev"
          >
            ← Zurück
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOffset(offset + PAGE_SIZE)}
            disabled={!canNext}
            data-testid="audit-next"
          >
            Weiter →
          </Button>
        </div>
      </div>
    </div>
  );
}

function parseValue<K extends keyof ListAuditParams>(key: K, value: string): ListAuditParams[K] | undefined {
  if (value === '') return undefined;
  if (key === 'actorId') {
    const n = Number(value);
    return (Number.isFinite(n) && n > 0 ? n : undefined) as ListAuditParams[K];
  }
  if (key === 'since' || key === 'until') {
    const d = new Date(value);
    return (Number.isNaN(d.getTime()) ? undefined : d) as ListAuditParams[K];
  }
  return value as ListAuditParams[K];
}

function toLocalInput(d: Date): string {
  // datetime-local expects "yyyy-MM-ddTHH:mm"
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
