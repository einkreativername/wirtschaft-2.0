/**
 * Analytics — Admin-Page (Welle 11 #11-6)
 *
 * Plausible-Event-Übersicht:
 *  - Top-10-Events der ausgewählten Periode
 *  - Trend-Chart für ein gewähltes Event
 *  - Wenn Plausible nicht konfiguriert: Setup-Hinweis statt Mock-Daten
 */
import { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card.js';
import { Button } from '../../components/ui/button.js';
import { Badge } from '../../components/ui/badge.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import {
  usePlausibleTopEvents,
  type PlausiblePeriod,
  type PlausibleEventCount,
} from '../../lib/analytics.js';
import { CHART_COLORS, CHART_DEFAULTS } from '../../lib/charts.js';
import { cn } from '../../lib/cn.js';

const PERIOD_OPTIONS: { value: PlausiblePeriod; label: string }[] = [
  { value: '7d', label: 'Letzte 7 Tage' },
  { value: '30d', label: 'Letzte 30 Tage' },
  { value: 'day', label: 'Heute' },
  { value: 'month', label: 'Dieser Monat' },
];

const EVENT_LABELS: Record<string, string> = {
  signup: 'Registrierung',
  login: 'Login',
  logout: 'Logout',
  first_order: 'Erste Bestellung',
  order_completed: 'Bestellung abgeschlossen',
  review_created: 'Bewertung erstellt',
  review_helpful: 'Bewertung als hilfreich',
  product_favorited: 'Produkt favorisiert',
  group_favorited: 'Gruppe favorisiert',
  favorite_added: 'Favorit hinzugefügt',
  newsletter_subscribed: 'Newsletter abonniert',
  beta_signup: 'Beta-Signup',
  pilot_region_registered: 'Pilot-Region registriert',
  admin_action: 'Admin-Aktion',
};

function formatEventName(name: string): string {
  return EVENT_LABELS[name] ?? name;
}

export function AnalyticsPage() {
  const [period, setPeriod] = useState<PlausiblePeriod>('7d');
  const [selectedEvent, setSelectedEvent] = useState<string | undefined>(undefined);

  const { data, isLoading, error, refetch, isFetching } = usePlausibleTopEvents({
    period,
    event: selectedEvent,
  });

  const top10 = useMemo(() => {
    if (!data) return [];
    return data.events.slice(0, 10);
  }, [data]);

  const maxCount = useMemo(() => {
    if (top10.length === 0) return 0;
    return Math.max(...top10.map((e: PlausibleEventCount) => e.count));
  }, [top10]);

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Plausible Event-Tracking (DSGVO-konform, kein Cookie, keine IP-Speicherung)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {PERIOD_OPTIONS.map((opt) => (
            <Button
              key={opt.value}
              size="sm"
              variant={period === opt.value ? 'default' : 'outline'}
              onClick={() => setPeriod(opt.value)}
              data-testid={`period-${opt.value}`}
            >
              {opt.label}
            </Button>
          ))}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => void refetch()}
            disabled={isFetching}
            data-testid="refresh"
          >
            {isFetching ? 'Lädt…' : '↻'}
          </Button>
        </div>
      </div>

      {error ? (
        <div
          className="rounded-md border border-destructive/50 bg-destructive/10 p-4"
          data-testid="error-banner"
        >
          <h3 className="font-semibold text-destructive">Fehler beim Laden</h3>
          <p className="text-sm text-destructive/90">
            Plausible-Stats konnten nicht abgerufen werden. Bitte Server-Logs prüfen.
          </p>
        </div>
      ) : data && !data.configured ? (
        <div
          className="rounded-md border border-yellow-500/30 bg-yellow-500/10 p-4"
          data-testid="not-configured"
        >
          <h3 className="font-semibold text-yellow-900 dark:text-yellow-200">
            Plausible nicht konfiguriert
          </h3>
          <p className="mt-1 text-sm text-yellow-900/90 dark:text-yellow-200/90">
            Setze <code>PLAUSIBLE_API_KEY</code> und <code>PLAUSIBLE_SITE_ID</code> in den
            Server-Env-Vars, um Event-Statistiken zu sehen. Tracking funktioniert trotzdem
            (Events werden vom Frontend an plausible.io gesendet).
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Plan-File:{' '}
            <code>docs/superpowers/plans/welle-11/welle-11-06-plausible-events.md</code>
          </p>
        </div>
      ) : null}

      {data?.configured ? (
        <>
          <Card data-testid="top-events-card">
            <CardHeader>
              <CardTitle>
                Top-Events {PERIOD_OPTIONS.find((p) => p.value === period)?.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-8 w-full" />
                  ))}
                </div>
              ) : top10.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Keine Events im gewählten Zeitraum. Tracking ist aktiv, Daten erscheinen
                  sobald User-Aktionen stattfinden.
                </p>
              ) : (
                <ul className="space-y-2" data-testid="event-list">
                  {top10.map((event) => {
                    const pct = maxCount > 0 ? (event.count / maxCount) * 100 : 0;
                    return (
                      <li
                        key={event.name}
                        className={cn(
                          'flex items-center gap-3 rounded-md border p-2 text-sm',
                          selectedEvent === event.name && 'border-primary bg-primary/5',
                        )}
                      >
                        <button
                          type="button"
                          className="flex-1 text-left"
                          onClick={() =>
                            setSelectedEvent((prev) =>
                              prev === event.name ? undefined : event.name,
                            )
                          }
                          data-testid={`event-${event.name}`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium">{formatEventName(event.name)}</span>
                            <Badge variant="secondary">{event.count.toLocaleString('de-DE')}</Badge>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-muted">
                            <div
                              className="h-full bg-primary transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          {selectedEvent ? (
            <Card data-testid="trend-card">
              <CardHeader>
                <CardTitle>
                  Trend: {formatEventName(selectedEvent)} ·{' '}
                  {PERIOD_OPTIONS.find((p) => p.value === period)?.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {data.trend && data.trend.length > 0 ? (
                  <div className="h-64 w-full" data-testid="trend-chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={data.trend} margin={CHART_DEFAULTS.margin}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis
                          dataKey="date"
                          stroke="hsl(var(--muted-foreground))"
                          fontSize={11}
                        />
                        <YAxis
                          stroke="hsl(var(--muted-foreground))"
                          fontSize={11}
                          allowDecimals={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'hsl(var(--background))',
                            border: '1px solid hsl(var(--border))',
                            borderRadius: 6,
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="count"
                          stroke={CHART_COLORS.chartPalette[0]}
                          strokeWidth={2}
                          dot={{ r: 3 }}
                          name={formatEventName(selectedEvent)}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Keine Trend-Daten verfügbar.
                  </p>
                )}
              </CardContent>
            </Card>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
