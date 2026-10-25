import { useState, type FormEvent } from 'react';
import { Button } from '../../ui/button.js';
import { Input } from '../../ui/input.js';
import { landingDe } from '../../../content/landing/content.js';
import { API_BASE } from '../../../lib/api.js';
import { PlausibleEvent } from '../../../lib/plausible.js';

const t = landingDe.newsletter;

/** Newsletter mit Double-Opt-In (Welle 11 #11-5).
 *  Server-Route: POST /api/newsletter/subscribe (Router an `/` gemountet).
 *  Verify-Mail: {PUBLIC_WEBAPP_URL}/api/newsletter/verify. Nach Prefix-Strip bleibt /newsletter/verify.
 *  404 (Route fehlt) wird als ruhiger Hinweis gezeigt, nicht als Fehler mit Statuscode.
 */
export function NewsletterCTA() {
  const [email, setEmail] = useState('');
  const [ok, setOk] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          locale: 'de',
          source: 'landing',
        }),
      });
      if (res.status === 404) {
        setUnavailable(true);
        return;
      }
      if (!res.ok) {
        setError('Anmeldung fehlgeschlagen. Bitte versuche es erneut.');
        return;
      }
      setOk(true);
      setEmail('');
      PlausibleEvent.newsletterSubscribed();
    } catch {
      setError('Netzwerkfehler. Bitte versuche es erneut.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="bg-muted/40 py-16" data-testid="landing-newsletter">
      <div className="container mx-auto px-4 max-w-xl text-center space-y-4">
        <h2 className="text-3xl font-bold">{t.title}</h2>
        <p className="text-muted-foreground">{t.subtitle}</p>
        {unavailable ? (
          <p className="text-muted-foreground" role="status" data-testid="newsletter-unavailable">
            Der Newsletter ist derzeit nicht verfügbar.
          </p>
        ) : ok ? (
          <p className="text-primary font-medium" role="status" data-testid="newsletter-success">
            Danke! Bitte bestätige deine Email — wir haben dir einen Link geschickt.
          </p>
        ) : (
          <form
            onSubmit={(e) => void onSubmit(e)}
            className="flex flex-col sm:flex-row gap-2"
            data-testid="newsletter-form"
          >
            <Input
              type="email"
              required
              placeholder={t.placeholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1"
              data-testid="newsletter-email"
            />
            <Button type="submit" disabled={loading} data-testid="newsletter-submit">
              {t.submit}
            </Button>
          </form>
        )}
        {error ? (
          <p className="text-sm text-destructive" role="alert" data-testid="newsletter-error">
            {error}
          </p>
        ) : null}
        <p className="text-xs text-muted-foreground">{t.privacy}</p>
      </div>
    </section>
  );
}
