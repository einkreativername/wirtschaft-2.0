import { EmptyState } from '@/components/ui/EmptyState';

/**
 * MessagesEmpty (W13-3) — Wird gezeigt, wenn keine Threads existieren.
 */
export function MessagesEmpty() {
  return (
    <EmptyState
      icon="forum"
      title="Noch keine Konversationen"
      description="Kontaktiere einen Producer von einer Produkt-Seite, um eine Nachricht zu starten."
      action={{ to: '/discover', label: 'Produkte entdecken' }}
      testId="threads-empty"
    />
  );
}
