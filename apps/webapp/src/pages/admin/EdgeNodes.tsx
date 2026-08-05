/**
 * EdgeNodes — Admin-Page (Welle 11 #11-1)
 *
 * Liste aller Edge-Nodes mit Health-Status + Summary-Cards.
 * Auto-Refresh 30s, manueller Refresh-Button + Heartbeat-Trigger.
 */
import { useState } from 'react';
import { useAdminEdgeNodesHealth, useAdminEdgeNodesSummary, useTriggerHeartbeat } from '../../lib/edge-nodes.js';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card.js';
import { Button } from '../../components/ui/button.js';
import { Badge } from '../../components/ui/badge.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { cn } from '../../lib/cn.js';
import { formatDistanceToNow } from 'date-fns';
import { de } from 'date-fns/locale';

const STATUS_STYLES: Record<string, string> = {
  ONLINE: 'bg-green-500/15 text-green-700 border-green-500/30',
  DEGRADED: 'bg-yellow-500/15 text-yellow-700 border-yellow-500/30',
  OFFLINE: 'bg-red-500/15 text-red-700 border-red-500/30',
  UNKNOWN: 'bg-gray-500/15 text-gray-700 border-gray-500/30',
};

const TYPE_LABELS: Record<string, string> = {
  LEAF: 'Leaf (Straßenlaterne)',
  CLUSTER_HEAD: 'Cluster-Head (Hofladen)',
  MUNICIPAL: 'Municipal (Rathaus)',
};

export function EdgeNodesPage() {
  const [filter, setFilter] = useState<{ nodeType?: 'LEAF' | 'CLUSTER_HEAD' | 'MUNICIPAL' }>({});
  const { data, isLoading, refetch } = useAdminEdgeNodesHealth(filter);
  const { data: summary } = useAdminEdgeNodesSummary();
  const heartbeat = useTriggerHeartbeat();

  return (
    <div className="container mx-auto px-4 py-8" data-testid="admin-edge-nodes">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <a href="/admin" className="hover:text-foreground">Admin</a>
            <span>/</span>
            <span>Edge-Nodes</span>
          </div>
          <h1 className="text-3xl font-bold">Edge-Node-Health</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Live-Status der registrierten Edge-Nodes (Dorflife-Infrastruktur)
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => void refetch()}
          data-testid="edge-nodes-refresh"
        >
          <span className="material-symbols-outlined text-base mr-1">refresh</span>
          Aktualisieren
        </Button>
      </div>

      {/* Summary-Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6" data-testid="edge-nodes-summary">
        <SummaryCard label="Gesamt" value={summary?.total} loading={isLoading} />
        <SummaryCard label="Online" value={summary?.online} loading={isLoading} tone="green" />
        <SummaryCard label="Degraded" value={summary?.degraded} loading={isLoading} tone="yellow" />
        <SummaryCard label="Offline" value={summary?.offline} loading={isLoading} tone="red" />
        <SummaryCard label="Unbekannt" value={summary?.unknown} loading={isLoading} tone="gray" />
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-4">
        {(['LEAF', 'CLUSTER_HEAD', 'MUNICIPAL'] as const).map((t) => (
          <Button
            key={t}
            variant={filter.nodeType === t ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter((f) => (f.nodeType === t ? {} : { nodeType: t }))}
          >
            {TYPE_LABELS[t]}
          </Button>
        ))}
      </div>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle>Edge-Nodes</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : !data?.items?.length ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              Keine Edge-Nodes gefunden.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Typ</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Letzter Heartbeat</th>
                    <th className="py-2 pr-4">Active</th>
                    <th className="py-2 pr-4 text-right">Aktionen</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((n) => (
                    <tr key={n.id} className="border-b last:border-0" data-testid={`edge-node-row-${n.id}`}>
                      <td className="py-3 pr-4 font-medium">{n.name}</td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {TYPE_LABELS[n.nodeType] ?? n.nodeType}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge className={cn('border', STATUS_STYLES[n.status])}>
                          {n.status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {n.lastHeartbeatAt
                          ? formatDistanceToNow(new Date(n.lastHeartbeatAt), {
                              addSuffix: true,
                              locale: de,
                            })
                          : '—'}
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {n.isActive ? 'Ja' : 'Nein'}
                      </td>
                      <td className="py-3 pr-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => heartbeat.mutate(n.id)}
                          disabled={heartbeat.isPending}
                          data-testid={`edge-node-heartbeat-${n.id}`}
                          aria-label={`Heartbeat triggern für ${n.name}`}
                        >
                          <span className="material-symbols-outlined text-base">favorite</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  loading,
  tone = 'default',
}: {
  label: string;
  value: number | undefined;
  loading: boolean;
  tone?: 'default' | 'green' | 'yellow' | 'red' | 'gray';
}) {
  const toneClasses: Record<string, string> = {
    default: 'border-border',
    green: 'border-green-500/30 bg-green-500/5',
    yellow: 'border-yellow-500/30 bg-yellow-500/5',
    red: 'border-red-500/30 bg-red-500/5',
    gray: 'border-gray-500/30 bg-gray-500/5',
  };
  return (
    <div className={cn('rounded-lg border p-4', toneClasses[tone])}>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      {loading ? <Skeleton className="h-8 w-12 mt-1" /> : <p className="text-2xl font-bold mt-1">{value ?? 0}</p>}
    </div>
  );
}
