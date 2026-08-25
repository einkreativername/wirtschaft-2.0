import { useQueryClient } from '@tanstack/react-query';
import { ErrorState } from '@/components/ui/ErrorState';
import { captureException } from '@/lib/sentry';

/**
 * ServerError — W13-1 — 500/Server-Error-Seite.
 * Manuell via /500 erreichbar (z.B. für Tests) oder über ErrorBoundary.
 */
export function ServerError({ error }: { error?: unknown }) {
  const qc = useQueryClient();

  // Report to Sentry if available
  if (error) {
    captureException(error, { source: 'ServerError-Page' });
  }

  function handleRetry() {
    void qc.invalidateQueries();
  }

  return (
    <div className="container">
      <ErrorState
        icon="cloud_off"
        title="Server-Fehler"
        description="Der Server hat einen Fehler gemeldet. Wir konnten deine Anfrage nicht verarbeiten."
        action={{ onClick: handleRetry, label: 'Erneut versuchen' }}
        secondaryAction={{ to: '/', label: 'Zur Startseite' }}
        testId="server-error"
      />
    </div>
  );
}
