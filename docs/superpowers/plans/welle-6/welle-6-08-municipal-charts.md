# Welle 6 Plan 08: Municipal-Dashboard-Charts (Recharts)

> **Status:** ✅ DONE (2026-07-24, Overview+Charts+Mock-API) | **Repo:** apps/webapp + apps/server | **Aufwand:** 1.5 Tage
> **Spec:** `docs/superpowers/specs/welle-6/README.md`
> **Muss-vor-Launch** (Top-5-Liste aus Spec-Pack-Audit)
> **Baut auf:** Welle 6 Plan 01 (Admin-Dashboard + Municipal-Dashboard aus Rev1) — Layout ist da, fehlen konkrete Charts

## Goal

Konkrete Visualisierungen für das Municipal-Dashboard mit Recharts: 6 Chart-Typen (Line, Bar, Pie, Area, Heatmap, KPI-Card), Mock-Data-Endpoint für Beta (echte Daten erst nach Cutover), responsive + accessible (WCAG-AA-Farben, Keyboard-Navigation).

## Architektur

```
packages/webapp/src/components/charts/         # Wiederverwendbare Chart-Components
├── ChartContainer.tsx                          # Wrapper mit Loading/Error/Empty-States
├── LineChartCard.tsx                           # Time-Series (z.B. Orders pro Monat)
├── BarChartCard.tsx                            # Categorical (z.B. Top-Producer)
├── PieChartCard.tsx                            # Distribution (z.B. Produkt-Kategorien)
├── AreaChartCard.tsx                           # Cumulative (z.B. CO₂-Einsparung kumulativ)
├── HeatmapCard.tsx                             # Matrix (z.B. Pickup-Locations × Wochentag)
├── KpiCard.tsx                                 # Big-Number (z.B. Anzahl Erzeuger)
├── ChartLegend.tsx                             # A11y-Legende
└── ChartSkeleton.tsx                           # Loading-State
packages/webapp/src/pages/admin/municipal/     # Municipal-Dashboard-Pages
├── Overview.tsx                                # Hauptseite mit 4 KPI-Cards + 2 Charts
├── Producers.tsx                               # Top-Producer-Liste + BarChart
├── Sales.tsx                                   # Umsatz-Trend + AreaChart
├── Sustainability.tsx                          # CO₂ + Food-Waste-Stats
├── RegionMap.tsx                               # Heatmap-Karte (MapLibre-Overlay)
└── Reports.tsx                                 # CSV/PNG-Export für Civic-Reports
packages/server/src/routes/admin/municipal/    # API-Routen
├── stats.ts                                    # Aggregierte Stats
├── producers.ts                                # Top-Producer-Liste
├── sales.ts                                    # Sales-Trend
└── sustainability.ts                           # CO₂/Food-Waste
packages/server/src/services/admin/             # Mock-Data-Generator (Beta)
└── mockStats.ts                                # Realistische Mock-Daten
```

## Task 1: Recharts-Dependency + Theme-Integration

**Files:**
- Modify: `packages/webapp/package.json` (recharts + date-fns)
- Create: `packages/webapp/src/lib/charts.ts` (Theme-Config)

**package.json:**
```json
{
  "dependencies": {
    "recharts": "^2.13.0",
    "date-fns": "^3.6.0"
  },
  "devDependencies": {
    "@types/recharts": "^2.0.0"
  }
}
```

**charts.ts (Theme + Farb-Palette):**
```typescript
// packages/webapp/src/lib/charts.ts

export const CHART_COLORS = {
  primary: '#347356',     // primary-alt Token
  primaryAlt: '#059669',  // 1.0-emerald
  secondary: '#525C56',
  accent: '#DAF0E2',      // primary-container
  warning: '#FBBF24',
  error: '#B3261E',
  neutral: '#767971',
  // ... 10 weitere Farben für Multi-Series
  chartPalette: [
    '#347356', '#059669', '#7FB3A0', '#C4D9CC',
    '#525C56', '#767971', '#A8ADA5', '#D1D4CD',
    '#E0A87C', '#D17B5C',
  ],
};

export const CHART_DEFAULTS = {
  margin: { top: 16, right: 16, bottom: 16, left: 16 },
  fontSize: 12,
  fontFamily: 'Inter, system-ui, sans-serif',
  gridStroke: '#E1E3DB',
  axisStroke: '#767971',
  animationDuration: 400,
};

export function formatCurrency(value: number, locale = 'de-DE'): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(value);
}

export function formatNumber(value: number, locale = 'de-DE'): string {
  return new Intl.NumberFormat(locale).format(value);
}

export function formatPercent(value: number, locale = 'de-DE'): string {
  return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(value);
}
```

**Tests:**
- CHART_COLORS exportiert mit 10+ Farben
- formatCurrency formatiert 1234.5 → "1.234,50 €" (de-DE)
- formatNumber, formatPercent analog

## Task 2: Wiederverwendbare Chart-Components

**Files:**
- Create: `packages/webapp/src/components/charts/ChartContainer.tsx`
- Create: `packages/webapp/src/components/charts/KpiCard.tsx`
- Create: `packages/webapp/src/components/charts/LineChartCard.tsx`
- Create: `packages/webapp/src/components/charts/BarChartCard.tsx`
- Create: `packages/webapp/src/components/charts/PieChartCard.tsx`
- Create: `packages/webapp/src/components/charts/AreaChartCard.tsx`

**ChartContainer.tsx (Skizze — Wrapper mit Loading/Error/Empty):**
```typescript
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/icons/Icon';
import { ChartSkeleton } from './ChartSkeleton';

interface ChartContainerProps {
  title: string;
  description?: string;
  isLoading?: boolean;
  error?: Error | null;
  isEmpty?: boolean;
  emptyMessage?: string;
  children: React.ReactNode;
  action?: React.ReactNode; // z.B. Export-Button
}

export function ChartContainer({
  title,
  description,
  isLoading,
  error,
  isEmpty,
  emptyMessage = 'Keine Daten verfügbar',
  children,
  action,
}: ChartContainerProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle>{title}</CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          {action}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <ChartSkeleton />
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-12 text-error">
            <Icon name="error" size={32} className="mb-2" />
            <p className="text-sm">{error.message}</p>
          </div>
        ) : isEmpty ? (
          <div className="flex flex-col items-center justify-center py-12 text-on-surface/50">
            <Icon name="inbox" size={32} className="mb-2" />
            <p className="text-sm">{emptyMessage}</p>
          </div>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}
```

**KpiCard.tsx (Skizze — Big-Number mit Trend-Indicator):**
```typescript
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/icons/Icon';
import { cn } from '@/lib/utils';

interface KpiCardProps {
  label: string;
  value: string | number;
  unit?: string;
  trend?: { value: number; direction: 'up' | 'down' | 'flat' };
  icon?: string;
  iconColor?: string;
  format?: 'number' | 'currency' | 'percent';
}

export function KpiCard({ label, value, unit, trend, icon, iconColor = 'text-primary', format }: KpiCardProps) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-3">
          <span className="text-sm text-on-surface/70">{label}</span>
          {icon && <Icon name={icon as any} size={20} className={iconColor} />}
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-brand font-bold">
            {typeof value === 'number' ? formatValue(value, format) : value}
          </span>
          {unit && <span className="text-sm text-on-surface/60">{unit}</span>}
        </div>
        {trend && (
          <div className={cn(
            'mt-2 text-xs flex items-center gap-1',
            trend.direction === 'up' && 'text-green-600',
            trend.direction === 'down' && 'text-red-600',
            trend.direction === 'flat' && 'text-on-surface/60',
          )}>
            <Icon
              name={trend.direction === 'up' ? 'trending_up' : trend.direction === 'down' ? 'trending_down' : 'trending_flat'}
              size={14}
            />
            <span>{trend.value > 0 ? '+' : ''}{trend.value}% {trend.direction === 'up' ? 'gestiegen' : trend.direction === 'down' ? 'gesunken' : 'unverändert'}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function formatValue(value: number, format?: KpiCardProps['format']): string {
  if (format === 'currency') return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(value);
  if (format === 'percent') return new Intl.NumberFormat('de-DE', { style: 'percent', maximumFractionDigits: 1 }).format(value);
  return new Intl.NumberFormat('de-DE').format(value);
}
```

**LineChartCard.tsx (Skizze — Time-Series mit Multi-Series):**
```typescript
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { CHART_COLORS, CHART_DEFAULTS } from '@/lib/charts';

interface LineSeries {
  dataKey: string;
  name: string;
  color?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
}

interface LineChartCardProps {
  data: Array<Record<string, any>>;
  xKey: string;
  series: LineSeries[];
  height?: number;
  yFormatter?: (value: number) => string;
  showLegend?: boolean;
}

export function LineChartCard({
  data,
  xKey,
  series,
  height = 300,
  yFormatter,
  showLegend = true,
}: LineChartCardProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={CHART_DEFAULTS.margin}>
        <CartesianGrid strokeDasharray="3 3" stroke={CHART_DEFAULTS.gridStroke} />
        <XAxis
          dataKey={xKey}
          stroke={CHART_DEFAULTS.axisStroke}
          fontSize={CHART_DEFAULTS.fontSize}
          tickLine={false}
        />
        <YAxis
          stroke={CHART_DEFAULTS.axisStroke}
          fontSize={CHART_DEFAULTS.fontSize}
          tickLine={false}
          tickFormatter={yFormatter}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #E1E3DB',
            borderRadius: '8px',
            fontSize: '12px',
          }}
          formatter={yFormatter}
        />
        {showLegend && <Legend wrapperStyle={{ fontSize: '12px' }} />}
        {series.map((s, idx) => (
          <Line
            key={s.dataKey}
            type="monotone"
            dataKey={s.dataKey}
            name={s.name}
            stroke={s.color || CHART_COLORS.chartPalette[idx % CHART_COLORS.chartPalette.length]}
            strokeWidth={s.strokeWidth || 2}
            strokeDasharray={s.strokeDasharray}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
            animationDuration={CHART_DEFAULTS.animationDuration}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
```

**BarChartCard.tsx, PieChartCard.tsx, AreaChartCard.tsx** analog (Recharts-Pattern).

**Tests (Vitest + React Testing Library):**
- KpiCard: rendert mit value + label
- KpiCard: trend up/down/flat zeigt korrektes Icon + Farbe
- KpiCard: format = 'currency' formatiert korrekt
- LineChartCard: rendert mit 1-3 Series
- Tooltip onHover zeigt korrekte Werte
- Empty-State: "Keine Daten verfügbar" + Inbox-Icon
- Loading-State: Skeleton mit Pulse-Animation
- Error-State: Error-Icon + Error-Message
- ResponsiveContainer resize bei window-resize

## Task 3: Mock-Data-Endpoint (Beta-Phase)

**Files:**
- Create: `packages/server/src/services/admin/mockStats.ts`
- Create: `packages/server/src/routes/admin/municipal/stats.ts`

**mockStats.ts (Skizze — Realistische Test-Daten):**
```typescript
import { addDays, addMonths, format, startOfMonth, subMonths } from 'date-fns';
import { de } from 'date-fns/locale';

export interface MockKpi {
  label: string;
  value: number;
  unit: string;
  format: 'number' | 'currency' | 'percent';
  trend: { value: number; direction: 'up' | 'down' | 'flat' };
  icon: string;
}

export interface MockTimeSeriesPoint {
  month: string;
  orders: number;
  revenue: number;
  co2Saved: number;
  activeProducers: number;
}

export interface MockTopProducer {
  id: string;
  name: string;
  location: string;
  totalRevenue: number;
  orderCount: number;
  productCount: number;
}

export function generateMockKpis(): MockKpi[] {
  return [
    {
      label: 'Aktive Erzeuger',
      value: 47,
      unit: '',
      format: 'number',
      trend: { value: 12, direction: 'up' },
      icon: 'agriculture',
    },
    {
      label: 'Bestellungen (30d)',
      value: 312,
      unit: '',
      format: 'number',
      trend: { value: 8, direction: 'up' },
      icon: 'shopping_cart',
    },
    {
      label: 'Umsatz (30d)',
      value: 18_540,
      unit: '€',
      format: 'currency',
      trend: { value: 15, direction: 'up' },
      icon: 'euro',
    },
    {
      label: 'CO₂ eingespart (30d)',
      value: 1240,
      unit: 'kg',
      format: 'number',
      trend: { value: 22, direction: 'up' },
      icon: 'eco',
    },
  ];
}

export function generateMockSalesTrend(months = 6): MockTimeSeriesPoint[] {
  const data: MockTimeSeriesPoint[] = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const month = startOfMonth(subMonths(now, i));
    data.push({
      month: format(month, 'MMM yy', { locale: de }),
      orders: Math.round(150 + Math.random() * 100),
      revenue: Math.round(8000 + Math.random() * 6000),
      co2Saved: Math.round(500 + Math.random() * 400),
      activeProducers: Math.round(30 + Math.random() * 15),
    });
  }
  return data;
}

export function generateMockTopProducers(limit = 10): MockTopProducer[] {
  const names = [
    { name: 'Hof Sonnenschein', location: 'Demmin' },
    { name: 'Bioland Wiese', location: 'Greifswald' },
    { name: 'Mosterei am See', location: 'Löcknitz' },
    { name: 'Kräutergarten Nord', location: 'Stralsund' },
    { name: 'Imkerei Bienenstock', location: 'Wolgast' },
  ];
  return names.slice(0, limit).map((n, i) => ({
    id: `producer-${i + 1}`,
    ...n,
    totalRevenue: Math.round(5000 - i * 400 + Math.random() * 800),
    orderCount: Math.round(80 - i * 8 + Math.random() * 15),
    productCount: Math.round(15 - i * 2 + Math.random() * 5),
  }));
}

export function generateMockCategoryDistribution(): Array<{ category: string; value: number }> {
  return [
    { category: 'Gemüse', value: 42 },
    { category: 'Obst', value: 18 },
    { category: 'Milchprodukte', value: 15 },
    { category: 'Brot & Backwaren', value: 12 },
    { category: 'Eier', value: 8 },
    { category: 'Sonstiges', value: 5 },
  ];
}
```

**API-Route `GET /api/admin/municipal/stats` (Municipal-Auth-Required):**
```typescript
import { Router } from 'express';
import { requireAuth, requireRole } from '@/auth/middleware';
import { generateMockKpis, generateMockSalesTrend, generateMockTopProducers, generateMockCategoryDistribution } from '@/services/admin/mockStats';

export const municipalStatsRouter = Router();

municipalStatsRouter.get(
  '/api/admin/municipal/stats',
  requireAuth,
  requireRole('municipal', 'admin'),
  async (req, res) => {
    res.json({
      kpis: generateMockKpis(),
      salesTrend: generateMockSalesTrend(6),
      topProducers: generateMockTopProducers(10),
      categoryDistribution: generateMockCategoryDistribution(),
      generatedAt: new Date().toISOString(),
    });
  }
);
```

**Tests:**
- generateMockKpis: 4 KPIs mit realistischen Werten
- generateMockSalesTrend: 6 Monate mit aufsteigendem Trend
- API-Route: 401 ohne Auth, 403 ohne Municipal-Rolle, 200 mit korrekten Daten
- IDOR: Municipal-A kann nur Stats seiner Region sehen (regionId-Filter)

## Task 4: Municipal-Dashboard-Overview-Page

**Files:**
- Create: `packages/webapp/src/pages/admin/municipal/Overview.tsx`

**Overview.tsx (Skizze — 4 KPI-Cards + 2 Charts):**
```typescript
import { useQuery } from '@tanstack/react-query';
import { Grid } from '@/components/ui/grid';
import { ChartContainer } from '@/components/charts/ChartContainer';
import { KpiCard } from '@/components/charts/KpiCard';
import { LineChartCard } from '@/components/charts/LineChartCard';
import { PieChartCard } from '@/components/charts/PieChartCard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Icon } from '@/components/icons/Icon';
import { useTranslation } from 'react-i18next';

export function MunicipalOverview() {
  const { t } = useTranslation('admin/municipal');
  const { data, isLoading, error } = useQuery({
    queryKey: ['municipal-stats'],
    queryFn: () => fetch('/api/admin/municipal/stats', { credentials: 'include' }).then((r) => r.json()),
  });

  if (isLoading) return <div>{t('loading')}</div>;
  if (error) return <div className="text-error">{t('error')}</div>;

  return (
    <div className="container mx-auto p-6 space-y-6">
      <header>
        <h1 className="text-3xl font-brand font-bold">{t('overview.title')}</h1>
        <p className="text-on-surface/70 mt-2">{t('overview.subtitle')}</p>
      </header>

      {/* 4 KPI-Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {data.kpis.map((kpi) => (
          <KpiCard
            key={kpi.label}
            label={kpi.label}
            value={kpi.value}
            unit={kpi.unit}
            format={kpi.format}
            trend={kpi.trend}
            icon={kpi.icon}
          />
        ))}
      </div>

      {/* Sales-Trend (LineChart) */}
      <ChartContainer
        title={t('salesTrend.title')}
        description={t('salesTrend.description')}
        action={
          <button className="text-sm text-primary flex items-center gap-1">
            <Icon name="download" size={16} />
            {t('export')}
          </button>
        }
      >
        <LineChartCard
          data={data.salesTrend}
          xKey="month"
          series={[
            { dataKey: 'orders', name: t('salesTrend.orders'), color: '#347356' },
            { dataKey: 'revenue', name: t('salesTrend.revenue'), color: '#059669', strokeDasharray: '5 5' },
          ]}
          yFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v.toString()}
        />
      </ChartContainer>

      {/* Category-Distribution (PieChart) */}
      <div className="grid lg:grid-cols-2 gap-4">
        <ChartContainer
          title={t('categoryDistribution.title')}
          description={t('categoryDistribution.description')}
        >
          <PieChartCard
            data={data.categoryDistribution}
            dataKey="value"
            nameKey="category"
          />
        </ChartContainer>

        <ChartContainer
          title={t('topProducers.title')}
          description={t('topProducers.description')}
        >
          <ul className="space-y-2">
            {data.topProducers.slice(0, 5).map((p) => (
              <li key={p.id} className="flex items-center justify-between p-2 hover:bg-surface-variant/30 rounded">
                <div>
                  <div className="font-medium">{p.name}</div>
                  <div className="text-xs text-on-surface/60">{p.location}</div>
                </div>
                <div className="text-right">
                  <div className="font-semibold">{p.totalRevenue.toLocaleString('de-DE')} €</div>
                  <div className="text-xs text-on-surface/60">{p.orderCount} Bestellungen</div>
                </div>
              </li>
            ))}
          </ul>
        </ChartContainer>
      </div>
    </div>
  );
}
```

**Tests:**
- 4 KPI-Cards rendern mit korrekten Werten
- LineChart zeigt Orders + Revenue mit gestrichelter Linie für Revenue
- PieChart zeigt 6 Kategorien
- Top-Producer-Liste zeigt 5 Producer
- Loading-Skeleton während Fetch
- Error-State bei API-Fehler
- i18n-Switches (de/en)

## Task 5: Sales + Sustainability + Region-Map (3 weitere Dashboard-Pages)

**Files:**
- Create: `packages/webapp/src/pages/admin/municipal/Sales.tsx`
- Create: `packages/webapp/src/pages/admin/municipal/Sustainability.tsx`
- Create: `packages/webapp/src/pages/admin/municipal/RegionMap.tsx`

**Sales.tsx (Skizze — Detaillierte Umsatz-Analyse):**
```typescript
import { useQuery } from '@tanstack/react-query';
import { ChartContainer } from '@/components/charts/ChartContainer';
import { LineChartCard, AreaChartCard, BarChartCard } from '@/components/charts/';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { formatCurrency } from '@/lib/charts';

export function MunicipalSales() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['municipal-sales'],
    queryFn: () => fetch('/api/admin/municipal/sales', { credentials: 'include' }).then((r) => r.json()),
  });

  return (
    <div className="container mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-brand font-bold">Umsatz-Analyse</h1>

      <ChartContainer title="Umsatz-Verlauf (12 Monate)" description="Monatlicher Gesamtumsatz">
        <AreaChartCard
          data={data?.monthlyRevenue || []}
          xKey="month"
          series={[
            { dataKey: 'revenue', name: 'Umsatz', color: '#347356' },
          ]}
          yFormatter={(v) => formatCurrency(v)}
        />
      </ChartContainer>

      <div className="grid lg:grid-cols-2 gap-4">
        <ChartContainer title="Top-Produkte" description="Nach Umsatz">
          <BarChartCard
            data={data?.topProducts || []}
            xKey="productName"
            series={[{ dataKey: 'revenue', name: 'Umsatz', color: '#059669' }]}
            yFormatter={(v) => formatCurrency(v)}
            layout="vertical"
          />
        </ChartContainer>

        <ChartContainer title="Payment-Methoden" description="Verteilung der Bezahlmethoden">
          <BarChartCard
            data={data?.paymentMethods || []}
            xKey="method"
            series={[{ dataKey: 'count', name: 'Anzahl', color: '#7FB3A0' }]}
          />
        </ChartContainer>
      </div>
    </div>
  );
}
```

**Sustainability.tsx (CO₂ + Food-Waste):**
- 2 KPI-Cards: "CO₂ eingespart" + "Lebensmittel gerettet"
- AreaChart: CO₂-Savings kumulativ
- BarChart: Food-Waste pro Monat (kg)

**RegionMap.tsx (MapLibre-Heatmap):**
- MapLibre-Karte mit Region-Polygon
- Heatmap-Overlay: Anzahl Bestellungen pro Pickup-Location
- Click auf Location → Producer-Details

**Tests:**
- Sales-Page: 3 Charts rendern mit korrekten Daten
- Sustainability: KPI-Cards + 2 Charts
- RegionMap: Karte lädt + Heatmap-Layer aktiv + Click-Handler

## Task 6: Reports-Export (CSV + PNG)

**Files:**
- Create: `packages/webapp/src/pages/admin/municipal/Reports.tsx`
- Create: `packages/webapp/src/lib/export.ts` (CSV + PNG-Export)

**export.ts (Skizze):**
```typescript
export function exportToCsv(filename: string, data: Array<Record<string, any>>): void {
  if (data.length === 0) return;

  const headers = Object.keys(data[0]);
  const csv = [
    headers.join(','),
    ...data.map((row) =>
      headers.map((field) => {
        const value = row[field];
        if (typeof value === 'string' && value.includes(',')) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(',')
    ),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function exportChartToPng(chartRef: HTMLElement, filename: string): Promise<void> {
  // html2canvas oder dom-to-image-more
  const html2canvas = (await import('html2canvas')).default;
  const canvas = await html2canvas(chartRef, { backgroundColor: 'white' });
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.png`;
    link.click();
    URL.revokeObjectURL(url);
  });
}
```

**Reports.tsx (Skizze — CSV/PNG-Export pro Chart):**
```typescript
import { exportToCsv, exportChartToPng } from '@/lib/export';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/icons/Icon';

export function MunicipalReports() {
  const { data } = useQuery({
    queryKey: ['municipal-stats'],
    queryFn: () => fetch('/api/admin/municipal/stats', { credentials: 'include' }).then((r) => r.json()),
  });

  const handleExportSalesCsv = () => {
    exportToCsv('sales-trend', data.salesTrend);
  };

  const handleExportTopProducersCsv = () => {
    exportToCsv('top-producers', data.topProducers);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-brand font-bold">Berichte & Exports</h1>

      <Card>
        <CardHeader>
          <CardTitle>CSV-Exporte</CardTitle>
          <CardDescription>Daten für eigene Analysen oder zur Weitergabe an Entscheidungsträger.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Button onClick={handleExportSalesCsv} variant="outline" className="w-full justify-start">
            <Icon name="download" size={20} className="mr-2" />
            Umsatz-Trend (CSV)
          </Button>
          <Button onClick={handleExportTopProducersCsv} variant="outline" className="w-full justify-start">
            <Icon name="download" size={20} className="mr-2" />
            Top-Produzenten (CSV)
          </Button>
          {/* Weitere Export-Buttons pro Dataset */}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>PNG-Exporte</CardTitle>
          <CardDescription>Chart-Screenshots für Präsentationen und Berichte.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => exportChartToPng(chartRef, 'sales-trend')} variant="outline">
            <Icon name="image" size={20} className="mr-2" />
            Umsatz-Chart als PNG
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
```

**Tests:**
- exportToCsv erzeugt valides CSV (RFC 4180)
- exportToCsv mit Komma in Werten → korrekt escaped
- exportChartToPng erzeugt PNG-Blob
- Download-Trigger funktioniert
- Empty-Data: kein Download

## Definition of Done

- [ ] Recharts + date-fns Dependencies
- [ ] 6 Chart-Components: ChartContainer, KpiCard, LineChart, BarChart, PieChart, AreaChart
- [ ] 5 Municipal-Dashboard-Pages: Overview, Sales, Sustainability, RegionMap, Reports
- [ ] Mock-Data-Endpoint (Beta) mit realistischen Daten
- [ ] Real-API-Endpoint (Post-Cutover) prepared
- [ ] CSV-Export + PNG-Export für alle Charts
- [ ] i18n (de + en) für alle UI-Texte
- [ ] A11y: WCAG-AA-Farbkontrast, Keyboard-Navigation, Screen-Reader-ARIA
- [ ] Responsive: Mobile (1-col), Tablet (2-col), Desktop (4-col)
- [ ] Tests: ≥ 80% Coverage
- [ ] All Quality-Gates PASSED

## Notes

- Recharts-Wahl statt Visx/D3: einfacher API, React-nativ, gute A11y-Support out-of-the-box
- Mock-Data ist critical für Beta, weil echte Daten erst nach Welle 7/8 verfügbar
- Real-API-Endpoint-Struktur ist vorbereitet (gleiche Response-Shape wie Mock)
- A11y ist nicht optional: Municipal-User = öffentliche Verwaltung = Compliance-Pflicht
- Reports-Export (CSV/PNG) ist Civic-Reports-Feature für politische Entscheidungsträger
- Performance: Recharts mit vielen Daten-Points (>1000) kann laggy sein → Sampling in Real-API
