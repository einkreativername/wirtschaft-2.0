import { useState } from 'react';
import { Button } from '../ui/button.js';
import { Input } from '../ui/input.js';
import { Label } from '../ui/label.js';
import { landingDe } from '../../content/landing/content.js';

const API_BASE = (import.meta.env['VITE_API_BASE'] as string | undefined) ?? 'http://localhost:3001';
const t = landingDe.beta;

export function BetaSignupForm({ className }: { className?: string }) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [roleInterest, setRoleInterest] = useState('CONSUMER');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('loading');
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/public/beta-signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name: name || undefined, roleInterest, message: message || undefined }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
        throw new Error(body.error?.message ?? `Fehler ${res.status}`);
      }
      setStatus('ok');
      setEmail('');
      setName('');
      setMessage('');
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Unbekannter Fehler');
    }
  }

  if (status === 'ok') {
    return (
      <div
        className={className}
        data-testid="beta-signup-success"
        role="status"
      >
        <p className="text-sm font-medium text-primary flex items-center gap-2">
          <span className="material-symbols-outlined">check_circle</span>
          {t.success}
        </p>
      </div>
    );
  }

  return (
    <form
      id="beta-signup"
      onSubmit={(e) => void onSubmit(e)}
      className={className}
      data-testid="beta-signup-form"
    >
      <div className="space-y-4">
        <div>
          <p className="text-lg font-semibold">{t.title}</p>
          <p className="text-sm text-muted-foreground mt-1">{t.subtitle}</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="beta-email">{t.email}</Label>
          <Input
            id="beta-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            data-testid="beta-email"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="beta-name">{t.name}</Label>
          <Input
            id="beta-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            data-testid="beta-name"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="beta-role">{t.role}</Label>
          <select
            id="beta-role"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={roleInterest}
            onChange={(e) => setRoleInterest(e.target.value)}
            data-testid="beta-role"
          >
            {t.roles.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="beta-message">{t.message}</Label>
          <textarea
            id="beta-message"
            className="flex min-h-[72px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            data-testid="beta-message"
          />
        </div>
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={status === 'loading'} data-testid="beta-submit">
          {status === 'loading' ? 'Sende…' : t.submit}
        </Button>
      </div>
    </form>
  );
}
