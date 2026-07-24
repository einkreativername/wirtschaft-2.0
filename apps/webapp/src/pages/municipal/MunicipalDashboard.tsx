import { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { Badge } from '../../components/ui/badge.js';
import { Input } from '../../components/ui/input.js';
import { useMunicipalDashboard } from '../../lib/municipal.js';
import { CHART_COLORS, CHART_DEFAULTS, formatCents, formatNumber } from '../../lib/charts.js';

export function MunicipalDashboard() {
  const [region, setRegion] = useState('Musterregion');
  const { data, isLoading, isError } = useMunicipalDashboard(region);

  return (
    <div className="container mx-auto px-4 py-8" data-testid="municipal-dashboard">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Municipal-Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Regionale Kennzahlen
            {data?.mock && (
              <Badge variant="warning" className="ml-2">
                Mock-Daten (Beta)
              </Badge>
            )}
          </p>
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

            <ChartCard title="Top-Erzeuger (Umsatz)">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.topProducers} margin={CHART_DEFAULTS.margin}>
                  <CartesianGrid stroke={CHART_DEFAULTS.gridStroke} strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(Number(v) / 100)}€`} />
                  <Tooltip formatter={(v) => formatCents(Number(v))} />
                  <Bar dataKey="revenueCents" name="Umsatz" fill={CHART_COLORS.primaryAlt} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Produkt-Kategorien">
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={data.categoryMix}
                    dataKey="value"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label={({ category }) => category}
                  >
                    {data.categoryMix.map((_, i) => (
                      <Cell
                        key={i}
                        fill={CHART_COLORS.chartPalette[i % CHART_COLORS.chartPalette.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="CO₂-Einsparung kumulativ (kg)">
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={data.co2Cumulative} margin={CHART_DEFAULTS.margin}>
                  <CartesianGrid stroke={CHART_DEFAULTS.gridStroke} strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="co2Kg"
                    name="CO₂ kg"
                    stroke={CHART_COLORS.primary}
                    fill={CHART_COLORS.accent}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <ChartCard title="Abholungen: Standort × Wochentag">
            <div className="overflow-x-auto" data-testid="pickup-heatmap">
              <HeatmapTable cells={data.pickupHeatmap} />
            </div>
          </ChartCard>
        </>
      )}
    </div>
  );
}

function Kpi({ title, value, icon }: { title: string; value: string; icon: string }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <span className="material-symbols-outlined text-muted-foreground text-xl mb-1 block">
          {icon}
        </span>
        <p className="text-sm text-muted-foreground">{title}</p>
        <p className="text-2xl font-bold">{value}</p>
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

function HeatmapTable({
  cells,
}: {
  cells: Array<{ weekday: string; location: string; pickups: number }>;
}) {
  const weekdays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const locations = [...new Set(cells.map((c) => c.location))];
  const max = Math.max(...cells.map((c) => c.pickups), 1);

  function cell(loc: string, day: string) {
    return cells.find((c) => c.location === loc && c.weekday === day)?.pickups ?? 0;
  }

  return (
    <table className="w-full text-xs border-collapse">
      <thead>
        <tr>
          <th className="p-2 text-left font-medium">Standort</th>
          {weekdays.map((d) => (
            <th key={d} className="p-2 font-medium">
              {d}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {locations.map((loc) => (
          <tr key={loc}>
            <td className="p-2 font-medium whitespace-nowrap">{loc}</td>
            {weekdays.map((d) => {
              const v = cell(loc, d);
              const intensity = v / max;
              return (
                <td
                  key={d}
                  className="p-2 text-center"
                  style={{
                    backgroundColor: `rgba(52, 115, 86, ${0.12 + intensity * 0.75})`,
                    color: intensity > 0.55 ? '#fff' : undefined,
                  }}
                  title={`${loc} ${d}: ${v}`}
                >
                  {v}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
