import { useState } from 'react';
import { Button } from '../ui/button.js';
import { Badge } from '../ui/badge.js';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card.js';
import {
  useEdgeNodes,
  useEdgeNodeHeartbeat,
  useDecommissionEdgeNode,
  type EdgeNode,
} from '../../lib/municipal.js';

interface EdgeNodeListProps {
  pilotRegionId: number;
  onEdit?: (node: EdgeNode) => void;
}

function statusVariant(status: EdgeNode['lastHeartbeatStatus']) {
  if (status === 'OK') return 'success' as const;
  if (status === 'DEGRADED') return 'warning' as const;
  if (status === 'OFFLINE') return 'destructive' as const;
  return 'secondary' as const;
}

function typeLabel(t: EdgeNode['nodeType']) {
  if (t === 'LEAF') return 'Leaf-Node';
  if (t === 'CLUSTER_HEAD') return 'Cluster-Head';
  return 'Municipal-Node';
}

function hoursAgo(iso: string | null): string {
  if (!iso) return '—';
  const ms = Date.now() - new Date(iso).getTime();
  const h = Math.floor(ms / 1000 / 3600);
  if (h < 1) return 'gerade eben';
  if (h < 24) return `vor ${h} h`;
  return `vor ${Math.floor(h / 24)} d`;
}

export function EdgeNodeList({ pilotRegionId, onEdit }: EdgeNodeListProps) {
  const { data, isLoading } = useEdgeNodes({ pilotRegionId });
  const heartbeat = useEdgeNodeHeartbeat();
  const decommission = useDecommissionEdgeNode();
  const [filter, setFilter] = useState<'all' | EdgeNode['nodeType']>('all');

  const nodes = (data?.nodes ?? []).filter((n) => filter === 'all' || n.nodeType === filter);

  return (
    <Card data-testid="edge-node-list">
      <CardHeader>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <CardTitle>Edge-Nodes</CardTitle>
          <div className="flex items-center gap-1">
            {(['all', 'LEAF', 'CLUSTER_HEAD', 'MUNICIPAL'] as const).map((t) => (
              <Button
                key={t}
                size="sm"
                variant={filter === t ? 'default' : 'outline'}
                onClick={() => setFilter(t)}
                data-testid={`edge-filter-${t}`}
              >
                {t === 'all' ? 'Alle' : typeLabel(t)}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading && <p className="text-sm text-muted-foreground">Lade Edge-Nodes…</p>}
        {!isLoading && nodes.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Noch keine Edge-Nodes registriert. Erstelle den ersten Node, um das Myzel-Netzwerk
            aufzubauen.
          </p>
        )}
        <ul className="space-y-2">
          {nodes.map((n) => (
            <li
              key={n.id}
              className="flex items-start justify-between gap-3 rounded-md border bg-card p-3"
              data-testid={`edge-item-${n.id}`}
            >
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold">{n.name}</span>
                  <Badge variant="outline">{typeLabel(n.nodeType)}</Badge>
                  <Badge variant={statusVariant(n.lastHeartbeatStatus)}>
                    {n.lastHeartbeatStatus}
                  </Badge>
                  {n.isActive ? null : (
                    <Badge variant="secondary" data-testid={`edge-decommissioned-${n.id}`}>
                      Außer Betrieb
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Letzter Heartbeat: {hoursAgo(n.lastHeartbeatAt)}
                  {n.address ? ` · ${n.address}` : ''}
                  {n.ipAddress ? ` · ${n.ipAddress}` : ''}
                  {n.firmwareVersion ? ` · FW ${n.firmwareVersion}` : ''}
                </p>
                {n.notes && <p className="text-xs">{n.notes}</p>}
              </div>
              <div className="flex flex-col gap-1 shrink-0">
                {n.isActive && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={heartbeat.isPending}
                    onClick={() => heartbeat.mutate({ id: n.id, status: 'OK' })}
                    data-testid={`edge-heartbeat-${n.id}`}
                  >
                    <span className="material-symbols-outlined text-sm">favorite</span>
                    Heartbeat
                  </Button>
                )}
                {onEdit && n.isActive && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onEdit(n)}
                    data-testid={`edge-edit-${n.id}`}
                  >
                    Bearbeiten
                  </Button>
                )}
                {n.isActive && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={decommission.isPending}
                    onClick={() => {
                      if (window.confirm(`Edge-Node "${n.name}" wirklich außer Betrieb nehmen?`)) {
                        decommission.mutate(n.id);
                      }
                    }}
                    data-testid={`edge-decommission-${n.id}`}
                  >
                    Außer Betrieb
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
