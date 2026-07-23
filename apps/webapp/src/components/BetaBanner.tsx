import { useState } from 'react';
import { X } from './icons.js';
import { Button } from './ui/button.js';

const STORAGE_KEY = 'wirtschaft-beta-dismissed';

/**
 * BetaBanner — zeigt einen schmalen Banner oben an, wenn die App in
 * Beta-Phase ist. User kann ihn dauerhaft dismissen (localStorage).
 *
 * Toggle: ENV `VITE_SHOW_BETA_BANNER` (default: true in dev, false in prod).
 *   - VITE_SHOW_BETA_BANNER=true → immer anzeigen
 *   - VITE_SHOW_BETA_BANNER=false → nie anzeigen
 *   - nicht gesetzt → in Dev an, in Prod aus
 */
export function BetaBanner() {
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(STORAGE_KEY) === '1';
  });

  const envValue = (import.meta.env['VITE_SHOW_BETA_BANNER'] as string | undefined) ?? '';
  const show =
    envValue === 'true' ||
    (envValue === '' && (import.meta.env['DEV'] ?? false));

  if (!show || dismissed) return null;

  function dismiss() {
    localStorage.setItem(STORAGE_KEY, '1');
    setDismissed(true);
  }

  return (
    <div
      role="status"
      aria-label="Beta-Hinweis"
      className="w-full bg-primary/10 border-b border-primary/20 text-sm"
      data-testid="beta-banner"
    >
      <div className="container flex items-center justify-between gap-2 py-1.5">
        <p className="flex items-center gap-2">
          <span className="material-symbols-outlined text-base text-primary" aria-hidden="true">science</span>
          <span>
            <strong>Beta-Phase</strong> — du nutzt eine Vorab-Version. Bugs gerne an{' '}
            <a className="underline underline-offset-2" href="mailto:hello@wirtschaft.local">
              hello@wirtschaft.local
            </a>
            .
          </span>
        </p>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={dismiss}
          aria-label="Banner schließen"
          data-testid="beta-banner-close"
        >
          <X />
        </Button>
      </div>
    </div>
  );
}
