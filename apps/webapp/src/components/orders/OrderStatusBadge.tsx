import { Badge } from '@/components/ui/badge';

const STATUS_MAP = {
  PENDING: { variant: 'secondary' as const, icon: 'schedule', label: 'Pending' },
  CONFIRMED: { variant: 'default' as const, icon: 'check_circle', label: 'Bestätigt' },
  PREPARING: { variant: 'default' as const, icon: 'inventory_2', label: 'In Vorbereitung' },
  READY: { variant: 'default' as const, icon: 'storefront', label: 'Abholbereit' },
  COMPLETED: { variant: 'secondary' as const, icon: 'verified', label: 'Abgeschlossen' },
  CANCELED: { variant: 'secondary' as const, icon: 'close', label: 'Storniert' },
  REFUNDED: { variant: 'secondary' as const, icon: 'undo', label: 'Erstattet' },
};

export type OrderStatusKey = keyof typeof STATUS_MAP;

export function OrderStatusBadge({ status }: { status: OrderStatusKey | string }) {
  const cfg = STATUS_MAP[status as OrderStatusKey] ?? STATUS_MAP.PENDING;
  return (
    <Badge variant={cfg.variant} className="gap-1" data-testid={`order-status-${status}`}>
      <span className="material-symbols-outlined text-sm">{cfg.icon}</span>
      {cfg.label}
    </Badge>
  );
}
