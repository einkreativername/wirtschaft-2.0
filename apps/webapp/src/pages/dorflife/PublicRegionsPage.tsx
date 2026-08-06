/**
 * PublicRegionsPage — Welle Branding #B.12
 *
 * Öffentliche Liste aller ACTIVE Pilot-Regionen mit 48h-Offline-Status.
 * Trust-Signal für die Dorflife-Story ("48h Offline-Garantie. Beweisbar.")
 */
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card.js';
import { Badge } from '../../components/ui/badge.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import {
  usePublicRegions,
  type PublicRegionStatus,
  type PublicRegionSummary,
} from '../../lib/public-regions.js';

function StatusBadge({ status }: { status: PublicRegionStatus }) {
  const variant: 'success' | 'warning' | 'destructive' | 'secondary' =
    status === 'HEALTHY'
      ? 'success'
      : status === 'DEGRADED'
        ? 'warning'
        : status === 'OFFLINE'
          ? 'destructive'
          : 'secondary';
  const label: Record<PublicRegionStatus, string> = {
    HEALTHY: 'Operational',
    DEGRADED: 'Beeinträchtigt',
    OFFLINE: 'Offline',
    UNKNOWN: 'Unbekannt',
  };
  return <Badge variant={variant} data-testid={`status-${status}`}>{label[status]}</Badge>;
}

function RelativeTime({ iso }: { iso: string | null }) {
  if (!iso) return <span className="text-muted-foreground">—</span>;
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(ms / 1000 / 60);
  if (mins < 1) return <>gerade eben</>;
  if (mins < 60) return <>vor {mins} min</>;
  const hours = Math.floor(mins / 60);
  if (hours < 48) return <>vor {hours} h</>;
  const days = Math.floor(hours / 24);
  return <>vor {days} Tagen</>;
}

function RegionCard({ region }: { region: PublicRegionSummary }) {
  return (
    <Card data-testid={`region-card-${region.slug}`} className="h-full">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-xl">{region.name}</CardTitle>
            <CardDescription>
              {region.state ? `${region.state} · ` : ''}
              {region.population != null
                ? `${region.population.toLocaleString('de-DE')} Einwohner`
                : ''}
            </CardDescription>
          </div>
          <StatusBadge status={region.status} />
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Edge-Nodes aktiv</span>
          <span className="font-medium">
            {region.activeEdgeNodeCount} / {region.edgeNodeCount}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Offline-Garantie</span>
          <Badge variant="outline">{region.offlineGuaranteeHours} h</Badge>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Letzter Heartbeat</span>
          <RelativeTime iso={region.lastHeartbeatAt} />
        </div>
      </CardContent>
    </Card>
  );
}

export function PublicRegionsPage() {
  const { data, isLoading, isError, error } = usePublicRegions();

  return (
    <div className="container mx-auto px-4 py-12 max-w-6xl" data-testid="page-public-regions">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2" data-testid="page-title">
          Aktive Pilot-Regionen
        </h1>
        <p className="text-muted-foreground max-w-2xl">
          Alle Regionen, in denen die Dorflife-Edge-Cloud live läuft. Der Status zeigt die
          48-Stunden-Offline-Garantie in Echtzeit — gemessen am letzten Heartbeat jedes
          Edge-Nodes. Daten aktualisieren sich automatisch alle 5 Minuten.
        </p>
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="loading-grid">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      ) : isError ? (
        <div
          className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive"
          data-testid="error-alert"
        >
          Regionen konnten nicht geladen werden: {String(error)}
        </div>
      ) : data && data.regions.length === 0 ? (
        <Card data-testid="empty-state">
          <CardContent className="py-12 text-center text-muted-foreground">
            <p>Derzeit sind keine Pilot-Regionen live.</p>
            <p className="mt-2 text-sm">
              Kommunen, die am Pilot-Programm teilnehmen möchten, können sich{' '}
              <Link to="/community" className="underline">
                hier
              </Link>{' '}
              melden.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="regions-grid">
          {data?.regions.map((r) => <RegionCard key={r.slug} region={r} />)}
        </div>
      )}

      <div className="mt-12 text-sm text-muted-foreground">
        <h2 className="font-semibold text-foreground mb-2">Status-Bedeutung</h2>
        <ul className="space-y-1 list-disc list-inside">
          <li><strong>Operational</strong> — letzter Heartbeat vor &lt; 5 Minuten</li>
          <li><strong>Beeinträchtigt</strong> — letzter Heartbeat 5 Minuten – 48 Stunden</li>
          <li><strong>Offline</strong> — letzter Heartbeat &gt; 48 Stunden (Garantie verletzt)</li>
          <li><strong>Unbekannt</strong> — Region hat aktive Nodes, aber noch keinen Heartbeat</li>
        </ul>
      </div>
    </div>
  );
}
