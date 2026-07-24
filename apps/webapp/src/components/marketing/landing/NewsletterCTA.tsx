import { useState } from 'react';
import { Button } from '../../ui/button.js';
import { Input } from '../../ui/input.js';
import { landingDe } from '../../../content/landing/content.js';

const API_BASE = (import.meta.env['VITE_API_BASE'] as string | undefined) ?? 'http://localhost:3001';
const t = landingDe.newsletter;

/** Newsletter reuses beta-signup endpoint with CONSUMER interest */
export function NewsletterCTA() {
  const [email, setEmail] = useState('');
  const [ok, setOk] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch(`${API_BASE}/public/beta-signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          roleInterest: 'CONSUMER',
          message: 'newsletter',
        }),
      });
      setOk(true);
      setEmail('');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="bg-muted/40 py-16" data-testid="landing-newsletter">
      <div className="container mx-auto px-4 max-w-xl text-center space-y-4">
        <h2 className="text-3xl font-bold">{t.title}</h2>
        <p className="text-muted-foreground">{t.subtitle}</p>
        {ok ? (
          <p className="text-primary font-medium" role="status">
            Danke — du bist auf der Liste.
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
        <p className="text-xs text-muted-foreground">{t.privacy}</p>
      </div>
    </section>
  );
}
