import { useEffect } from 'react';
import { ErrorState } from '@/components/ui/ErrorState';
import { useOnlineStatus } from '@/lib/useOnlineStatus';

/**
 * Offline — W13-1 — Wird gerendert, wenn navigator.onLine === false.
 * AppShell leitet hierhin um (statt normaler Page).
 */
export function Offline() {
  const online = useOnlineStatus();

  // Wenn doch wieder online: navigate zu home (über window.location, da useNavigate evtl. nicht verfügbar)
  useEffect(() => {
    if (online && typeof window !== 'undefined') {
      window.location.href = '/';
    }
  }, [online]);

  return (
    <div className="container">
      <ErrorState
        icon="wifi_off"
        title="Du bist offline"
        description="Ohne Internetverbindung können wir leider keine Inhalte laden. Bitte überprüfe deine Verbindung und versuche es erneut."
        action={{
          onClick: () => {
            if (typeof window !== 'undefined') window.location.reload();
          },
          label: 'Erneut versuchen',
        }}
        testId="offline-page"
      />
    </div>
  );
}
