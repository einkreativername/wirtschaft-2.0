import { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { isDemoUser } from '@/lib/demo-mode';

const STORAGE_KEY = 'wirtschaft-demo-banner-dismissed';

/**
 * DemoModeBanner (W13-4) — Gelber Top-Banner wenn Demo-User eingeloggt ist.
 *
 * Dismissable per X-Button (sessionStorage). Klar sichtbar dass Daten
 * Demo-Daten sind, damit der User nicht denkt es sind echte User.
 */
export function DemoModeBanner() {
  const { user } = useAuth();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem(STORAGE_KEY) === '1';
  });

  if (!isDemoUser(user) || dismissed) return null;

  function handleDismiss() {
    setDismissed(true);
    sessionStorage.setItem(STORAGE_KEY, '1');
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="demo-mode-banner"
      className="bg-amber-100 text-amber-900 border-b border-amber-300 px-4 py-2 flex items-center justify-center gap-3 text-sm"
    >
      <span className="material-symbols-outlined text-base" aria-hidden="true">science</span>
      <span>
        <strong>Demo-Mode aktiv</strong> — alle Daten sind Beispieldaten, Aktionen wirken sich nicht auf echte User aus.
      </span>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Banner schließen"
        data-testid="demo-mode-banner-close"
        className="ml-2 p-1 rounded hover:bg-amber-200 transition-colors"
      >
        <span className="material-symbols-outlined text-base" aria-hidden="true">close</span>
      </button>
    </div>
  );
}
