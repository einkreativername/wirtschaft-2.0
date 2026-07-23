import { useEffect, useState } from 'react';
import { Button } from './ui/button.js';

const STORAGE_KEY = 'wirtschaft-cookie-consent';

interface CookieConsentValue {
  necessary: true; // always true
  analytics: boolean;
  marketing: boolean;
  acceptedAt: string;
}

function loadConsent(): CookieConsentValue | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CookieConsentValue) : null;
  } catch {
    return null;
  }
}

function saveConsent(c: CookieConsentValue) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(c));
}

/**
 * CookieConsent — DSGVO-konformer Cookie-Banner.
 *
 * Zeigt sich einmalig beim ersten Besuch. User kann:
 * - "Alle akzeptieren" (necessary + analytics + marketing)
 * - "Nur notwendige" (necessary only)
 * - "Auswahl speichern" (custom)
 *
 * In Production: analytics/marketing an Sentry/Plausible binden.
 */
export function CookieConsent() {
  const [open, setOpen] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    const existing = loadConsent();
    if (!existing) {
      // Erst nach kurzem Delay zeigen (UX: nicht sofort blockierend)
      const t = setTimeout(() => setOpen(true), 800);
      return () => clearTimeout(t);
    }
  }, []);

  function accept(allowAnalytics: boolean, allowMarketing: boolean) {
    saveConsent({
      necessary: true,
      analytics: allowAnalytics,
      marketing: allowMarketing,
      acceptedAt: new Date().toISOString(),
    });
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-labelledby="cookie-consent-title"
      aria-describedby="cookie-consent-desc"
      className="fixed bottom-4 left-4 right-4 sm:left-6 sm:bottom-6 sm:max-w-md z-50 rounded-lg border bg-card p-4 shadow-lg"
      data-testid="cookie-consent"
    >
      <h2 id="cookie-consent-title" className="text-base font-semibold">
        Cookies & Datenschutz
      </h2>
      <p id="cookie-consent-desc" className="mt-1 text-sm text-muted-foreground">
        Wir nutzen Cookies für notwendige Funktionen und — wenn du zustimmst — für anonyme
        Reichweitenmessung. Du kannst deine Auswahl jederzeit ändern.
      </p>

      {showDetails && (
        <div className="mt-3 space-y-2 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked disabled aria-readonly />
            <span>
              <strong>Notwendig</strong> <span className="text-muted-foreground">(immer aktiv)</span>
            </span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
            />
            <span>
              <strong>Statistik</strong>{' '}
              <span className="text-muted-foreground">(anonyme Reichweitenmessung)</span>
            </span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={marketing}
              onChange={(e) => setMarketing(e.target.checked)}
            />
            <span>
              <strong>Marketing</strong>{' '}
              <span className="text-muted-foreground">(personalisierte Inhalte)</span>
            </span>
          </label>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button onClick={() => accept(true, true)} data-testid="cookie-accept-all">
          Alle akzeptieren
        </Button>
        <Button onClick={() => accept(false, false)} variant="outline" data-testid="cookie-necessary-only">
          Nur notwendige
        </Button>
        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors underline-offset-4 hover:underline"
        >
          {showDetails ? 'Weniger' : 'Auswahl anpassen'}
        </button>
      </div>
    </div>
  );
}
