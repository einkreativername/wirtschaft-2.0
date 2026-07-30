import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { Badge } from '../../components/ui/badge.js';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { DorflifeLogo } from '../../components/branding/DorflifeLogo.js';
import { PilotRegionForm } from '../../components/municipal/PilotRegionForm.js';
import { EdgeNodeForm } from '../../components/municipal/EdgeNodeForm.js';
import { EdgeNodeList } from '../../components/municipal/EdgeNodeList.js';
import { MunicipalProfileForm } from '../../components/municipal/MunicipalProfileForm.js';
import { useMunicipalDashboard } from '../../lib/municipal.js';
import {
  useMyPilot,
  useOfflineReport,
  usePilotKpi,
  useTransitionPilot,
  type EdgeNode,
  type OfflineReport,
  type PilotRegion,
  type PilotStatus,
} from '../../lib/municipal.js';
import { CHART_COLORS, CHART_DEFAULTS, formatCents, formatNumber } from '../../lib/charts.js';
import { cn } from '../../lib/cn.js';

const STATUS_FLOW: { from: PilotStatus; to: PilotStatus; label: string }[] = [
  { from: 'PENDING', to: 'APPROVED', label: 'Genehmigen' },
  { from: 'APPROVED', to: 'ACTIVE', label: 'Go-Live' },
  { from: 'ACTIVE', to: 'ARCHIVED', label: 'Archivieren' },
];

function isDorflife(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.getAttribute('data-brand') === 'dorflife';
}

export function MunicipalDashboard() {
  const [region, setRegion] = useState('Musterregion');
  const [dorflife, setDorflife] = useState<boolean>(isDorflife);
  const { data, isLoading, isError } = useMunicipalDashboard(region);

  // Beobachte Brand-Wechsel
  useEffect(() => {
    const obs = new MutationObserver(() => setDorflife(isDorflife()));
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-brand'],
    });
    return () => obs.disconnect();
  }, []);

  if (dorflife) return <DorflifeMunicipalView />;

  return (
    <div className="container mx-auto px-4 py-8" data-testid="municipal-dashboard">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Municipal-Dashboard</h1>
          <div className="text-sm text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
            <span>Regionale Kennzahlen</span>
            {data?.mock && (
              <Badge variant="warning">Mock-Daten (Beta)</Badge>
            )}
          </div>
        </div>
        <div className="w-full max-w-xs">
          <label className="text-xs text-muted-foreground" htmlFor="region">
            Region
          </label>
          <Input
            id="region"
            value={region}
            onChange={(e) => setRegion(e.target.value || 'Musterregion')}
            data-testid="region-input"
          />
        </div>
      </div>

      {isLoading && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      )}

      {isError && (
        <p className="text-destructive mb-6">Dashboard konnte nicht geladen werden.</p>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8" data-testid="municipal-kpis">
            <Kpi title="Erzeuger" value={formatNumber(data.kpis.producers)} icon="agriculture" />
            <Kpi title="Verbraucher" value={formatNumber(data.kpis.consumers)} icon="group" />
            <Kpi title="Bestellungen (30d)" value={formatNumber(data.kpis.orders30d)} icon="shopping_cart" />
            <Kpi title="Umsatz (30d)" value={formatCents(data.kpis.revenue30dCents)} icon="euro" />
            <Kpi title="CO₂ gespart" value={`${formatNumber(data.kpis.co2SavedKg)} kg`} icon="eco" />
            <Kpi
              title="Food-Waste vermieden"
              value={`${formatNumber(data.kpis.foodWasteAvoidedKg)} kg`}
              icon="recycling"
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-6 mb-6">
            <ChartCard title="Bestellungen pro Monat">
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={data.ordersTrend} margin={CHART_DEFAULTS.margin}>
                  <CartesianGrid stroke={CHART_DEFAULTS.gridStroke} strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="orders"
                    name="Bestellungen"
                    stroke={CHART_COLORS.primary}
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Top-Erzeuger (30d)">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.topProducers} margin={CHART_DEFAULTS.margin}>
                  <CartesianGrid stroke={CHART_DEFAULTS.gridStroke} strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => formatCents(v)} />
                  <Bar dataKey="revenueCents" name="Umsatz" fill={CHART_COLORS.accent} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}

function Kpi({ title, value, icon }: { title: string; value: string; icon: string }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
          </div>
          <span className="material-symbols-outlined text-primary text-3xl">{icon}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

// ─── Dorflife-Municipal-View (Welle 10) ────────────────────────────

function DorflifeMunicipalView() {
  const { data: myPilotData, isLoading: pilotLoading } = useMyPilot();
  const pilot = myPilotData?.pilot ?? null;
  const pilots = myPilotData?.pilots ?? [];
  const kpi = usePilotKpi();
  const transition = useTransitionPilot();
  const report = useOfflineReport(pilot?.id ?? null);
  const [editingNode, setEditingNode] = useState<EdgeNode | null>(null);
  const [showNewNode, setShowNewNode] = useState(false);

  return (
    <div className="container mx-auto px-4 py-8" data-testid="municipal-dorflife">
      <div className="flex flex-wrap items-center gap-4 mb-8">
        <DorflifeLogo size={48} />
        <div>
          <h1 className="text-3xl font-bold">Digital Dorflife — Kommune</h1>
          <p className="text-sm text-muted-foreground">
            Pilot-Region · Edge-Cloud · 48h Offline-Garantie
          </p>
        </div>
      </div>

      {pilotLoading && (
        <div className="grid lg:grid-cols-3 gap-4 mb-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      )}

      {kpi.data?.kpi && (
        <div className="grid lg:grid-cols-4 gap-4 mb-6" data-testid="dorflife-kpi-bar">
          <Kpi title="Pilot-Region" value={kpi.data.kpi.pilotName} icon="agriculture" />
          <Kpi
            title="Status"
            value={kpi.data.kpi.status}
            icon={kpi.data.kpi.status === 'ACTIVE' ? 'check_circle' : 'pending'}
          />
          <Kpi
            title="Edge-Nodes online"
            value={`${kpi.data.kpi.onlineEdgeNodeCount} / ${kpi.data.kpi.edgeNodeCount}`}
            icon="hub"
          />
          <Kpi
            title="Offline-Garantie"
            value={`${kpi.data.kpi.offlineGuaranteeHours} h`}
            icon="cloud_off"
          />
        </div>
      )}

      {pilot ? (
        <div className="space-y-6">
          <MunicipalProfileForm />
          <PilotStatusCard
            pilot={pilot}
            onTransition={(to) => transition.mutate({ id: pilot.id, to })}
            busy={transition.isPending}
          />
          {pilot.id && (
            <>
              {report.data && <OfflineReportCard report={report.data.report} />}
              <EdgeNodeList
                pilotRegionId={pilot.id}
                onEdit={(n) => {
                  setEditingNode(n);
                  setShowNewNode(false);
                }}
              />
              {editingNode && (
                <EdgeNodeForm
                  pilotRegionId={pilot.id}
                  node={editingNode}
                  onSuccess={() => setEditingNode(null)}
                  onCancel={() => setEditingNode(null)}
                />
              )}
              {showNewNode && !editingNode && (
                <EdgeNodeForm
                  pilotRegionId={pilot.id}
                  node={null}
                  onSuccess={() => setShowNewNode(false)}
                  onCancel={() => setShowNewNode(false)}
                />
              )}
              {!showNewNode && !editingNode && (
                <div className="flex justify-end">
                  <Button onClick={() => setShowNewNode(true)} data-testid="edge-new-btn">
                    <span className="material-symbols-outlined text-sm mr-1">add</span>
                    Edge-Node registrieren
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <PilotOnboardingView pilots={pilots} />
      )}
    </div>
  );
}

function PilotStatusCard({
  pilot,
  onTransition,
  busy,
}: {
  pilot: PilotRegion;
  onTransition: (to: PilotStatus) => void;
  busy: boolean;
}) {
  const next = STATUS_FLOW.filter((s) => s.from === pilot.status);
  return (
    <Card data-testid="pilot-status-card">
      <CardHeader>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <CardTitle>{pilot.name}</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              Slug: <code className="bg-muted px-1 py-0.5 rounded">{pilot.slug}</code>
              {pilot.population && ` · ${pilot.population.toLocaleString('de-DE')} Einwohner`}
              {pilot.areaKm2 && ` · ${pilot.areaKm2} km²`}
            </p>
          </div>
          <Badge variant={pilot.status === 'ACTIVE' ? 'success' : 'secondary'}>
            {pilot.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {next.map((step) => (
            <Button
              key={step.to}
              variant="default"
              disabled={busy}
              onClick={() => onTransition(step.to)}
              data-testid={`pilot-transition-${step.to}`}
            >
              {step.label}
            </Button>
          ))}
          {pilot.status === 'PENDING' && (
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => onTransition('ARCHIVED')}
              data-testid="pilot-transition-ARCHIVED"
            >
              Zurückziehen
            </Button>
          )}
        </div>
        {pilot.notes && (
          <div className="rounded-md border bg-muted/30 p-3 text-sm">
            <p className="text-xs text-muted-foreground mb-1">Notizen</p>
            <p className="whitespace-pre-wrap">{pilot.notes}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function OfflineReportCard({ report }: { report: OfflineReport }) {
  return (
    <Card data-testid="offline-report-card">
      <CardHeader>
        <CardTitle>48h-Offline-Report</CardTitle>
        <p className="text-sm text-muted-foreground">
          Edge-Nodes, deren letzter Heartbeat älter als 48 Stunden ist.
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
          <Badge variant="success">OK: {report.online}</Badge>
          <Badge variant="warning">Degraded: {report.degraded}</Badge>
          <Badge variant="destructive">Offline: {report.offline}</Badge>
          <Badge variant="secondary">Unbekannt: {report.unknown}</Badge>
        </div>
        {report.offlineNodes.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Alle Edge-Nodes sind innerhalb des 48h-Fensters. ✓
          </p>
        ) : (
          <ul className="space-y-1.5 text-sm">
            {report.offlineNodes.map((n) => (
              <li
                key={n.id}
                className="flex items-center justify-between gap-2 border-b pb-1"
              >
                <span className="font-medium">{n.name}</span>
                <span className="text-xs text-muted-foreground">
                  Letzter Heartbeat: {n.hoursSinceHeartbeat ?? '—'} h
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function PilotOnboardingView({ pilots }: { pilots: PilotRegion[] }) {
  return (
    <div className="space-y-6" data-testid="pilot-onboarding">
      <Card>
        <CardHeader>
          <CardTitle>Pilot-Region anlegen</CardTitle>
          <p className="text-sm text-muted-foreground">
            Du bist als MUNICIPAL-User eingeloggt, hast aber noch keine Pilot-Region.
            Lege jetzt eine an — der Status startet als PENDING, das Dorflife-Team
            prüft deinen Antrag und schaltet deine Kommune frei.
          </p>
        </CardHeader>
        <CardContent>
          <PilotRegionForm pilot={null} />
        </CardContent>
      </Card>

      {pilots.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Mehrere Pilot-Regionen (Admin-View)</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {pilots.map((p) => (
                <li key={p.id} className="flex items-center justify-between text-sm">
                  <span>
                    {p.name} <code className="text-xs text-muted-foreground">/{p.slug}</code>
                  </span>
                  <Badge variant="outline">{p.status}</Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Re-export for cn usage
export { cn };
