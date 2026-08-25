import { EmptyState } from '@/components/ui/EmptyState';

/**
 * OrdersEmpty (W13-3) — Wird gezeigt, wenn der User keine Bestellungen hat.
 */
export function OrdersEmpty() {
  return (
    <EmptyState
      icon="receipt_long"
      title="Du hast noch keine Bestellungen"
      description="Sobald du bei einem regionalen Erzeuger bestellst, findest du hier deine Bestellhistorie."
      action={{ to: '/discover', label: 'Jetzt entdecken' }}
      secondaryAction={{ to: '/search', label: 'Produkte suchen' }}
      testId="orders-empty"
    />
  );
}
