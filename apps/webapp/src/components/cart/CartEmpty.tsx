import { EmptyState } from '@/components/ui/EmptyState';

/**
 * CartEmpty (W13-3) — Wird gezeigt, wenn der Warenkorb leer ist.
 */
export function CartEmpty() {
  return (
    <EmptyState
      icon="shopping_cart"
      title="Dein Warenkorb ist leer"
      description="Entdecke regionale Produkte von Erzeugern in deiner Nähe und füge sie dem Warenkorb hinzu."
      action={{ to: '/discover', label: 'Produkte entdecken' }}
      secondaryAction={{ to: '/favorites', label: 'Favoriten ansehen' }}
      testId="cart-empty"
    />
  );
}
