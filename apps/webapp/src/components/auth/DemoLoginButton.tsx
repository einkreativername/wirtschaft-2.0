import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { ApiError, NetworkError } from '@/lib/api';
import { isDemoModeEnabled } from '@/lib/demo-mode';
import { captureException } from '@/lib/sentry';

/**
 * DemoLoginButton (W13-4) — 1-Click-Login als Demo-User.
 *
 * Nur sichtbar wenn VITE_DEMO_MODE=true (Frontend) UND DEMO_MODE=1 (Server).
 * Klick → POST /api/auth/demo-login → JWT → redirect zu /discover.
 *
 * Wichtig: Endpoint gibt 404 zurück wenn Server-ENV nicht gesetzt.
 * Siehe docs/superpowers/plans/welle-13/welle-13-04-onboarding-demo.md
 */
export function DemoLoginButton() {
  const navigate = useNavigate();
  const { refreshUser, setOnboarded } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isDemoModeEnabled) return null;

  async function handleDemoLogin() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/demo-login', {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) {
        if (res.status === 404) {
          throw new ApiError(
            'Demo-Mode ist auf dem Server nicht aktiviert. Bitte Backend-ENV DEMO_MODE=1 setzen.',
            404,
            'DEMO_MODE_DISABLED',
          );
        }
        let payload: { message?: string; code?: string } = {};
        try {
          payload = await res.json();
        } catch {
          // ignore
        }
        throw new ApiError(
          payload.message ?? `Demo-Login fehlgeschlagen (${res.status})`,
          res.status,
          payload.code ?? 'UNKNOWN',
        );
      }
      const data = (await res.json()) as {
        accessToken: string;
        user: { id: number; email: string; firstName: string | null; lastName: string | null; role: string; roles: string[]; onboarded: boolean };
      };

      // Store token and trigger user-fetch
      localStorage.setItem('wirtschaft-access-token', data.accessToken);
      setOnboarded(); // optimistic; refreshUser() overrides
      await refreshUser();
      navigate(data.user.onboarded ? '/discover' : '/onboarding');
    } catch (err) {
      captureException(err, { source: 'DemoLoginButton' });
      if (err instanceof NetworkError || (err instanceof TypeError && err.message.toLowerCase().includes('fetch'))) {
        setError('Server nicht erreichbar — Demo-Mode braucht ein laufendes Backend.');
      } else if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Demo-Login fehlgeschlagen.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2" data-testid="demo-login-container">
      <div className="relative">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t border-dashed" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-card px-2 text-muted-foreground uppercase tracking-wide">
            oder
          </span>
        </div>
      </div>
      <Button
        type="button"
        variant="default"
        size="lg"
        onClick={handleDemoLogin}
        disabled={loading}
        data-testid="demo-login-button"
        className="w-full bg-gradient-to-r from-primary to-emerald-600 hover:from-primary/90 hover:to-emerald-600/90"
      >
        <span className="material-symbols-outlined text-base mr-2" aria-hidden="true">rocket_launch</span>
        {loading ? 'Demo wird geladen…' : 'Demo-Mode starten'}
      </Button>
      <p className="text-xs text-muted-foreground text-center" data-testid="demo-login-hint">
        Sofort Zugang zu allen Features ohne Account-Erstellung.
      </p>
      {error && (
        <p
          role="alert"
          data-testid="demo-login-error"
          className="text-sm text-destructive text-center"
        >
          {error}
        </p>
      )}
    </div>
  );
}
