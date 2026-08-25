import { Link } from 'react-router-dom';
import { ErrorState } from '@/components/ui/ErrorState';

/**
 * NotFound — W13-1 — 404-Seite.
 * Catch-all Route im Router.
 */
export function NotFound() {
  return (
    <div className="container">
      <ErrorState
        icon="travel_explore"
        title="Seite nicht gefunden"
        description="Die gesuchte Seite existiert nicht oder wurde verschoben."
        action={{ to: '/', label: 'Zur Startseite' }}
        secondaryAction={{ to: '/discover', label: 'Stattdessen entdecken' }}
        testId="not-found"
      >
        <p className="text-xs text-muted-foreground text-center">
          Falls du einen Tippfehler in der URL vermutest, überprüfe die Adresse oder
          {' '}
          <Link to="/search" className="underline">suche nach Inhalten</Link>.
        </p>
      </ErrorState>
    </div>
  );
}
