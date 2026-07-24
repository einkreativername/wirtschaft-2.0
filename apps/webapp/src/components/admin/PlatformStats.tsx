import { Card, CardContent } from '../ui/card.js';
import { Skeleton } from '../ui/skeleton.js';
import type { PlatformStats as Stats } from '../../lib/admin.js';

interface PlatformStatsProps {
  stats?: Stats;
  isLoading?: boolean;
}

const KPI = [
  { key: 'totalUsers' as const, label: 'User gesamt', icon: 'group', format: (n: number) => String(n) },
  { key: 'totalProducers' as const, label: 'Produzenten', icon: 'agriculture', format: (n: number) => String(n) },
  { key: 'orders30d' as const, label: 'Bestellungen (30d)', icon: 'shopping_cart', format: (n: number) => String(n) },
  {
    key: 'revenue30dCents' as const,
    label: 'Umsatz (30d)',
    icon: 'euro',
    format: (n: number) => `${(n / 100).toFixed(2)} €`,
  },
  {
    key: 'pendingVerifications' as const,
    label: 'Offene Verifizierungen',
    icon: 'verified_user',
    format: (n: number) => String(n),
  },
];

export function PlatformStats({ stats, isLoading }: PlatformStatsProps) {
  if (isLoading || !stats) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4" data-testid="platform-stats-loading">
        {KPI.map((k) => (
          <Skeleton key={k.key} className="h-28" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4" data-testid="platform-stats">
      {KPI.map((k) => (
        <Card key={k.key} data-testid={`kpi-${k.key}`}>
          <CardContent className="pt-6">
            <span className="material-symbols-outlined text-muted-foreground text-xl mb-2 block">
              {k.icon}
            </span>
            <p className="text-sm text-muted-foreground">{k.label}</p>
            <p className="text-2xl font-bold">{k.format(stats[k.key])}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
