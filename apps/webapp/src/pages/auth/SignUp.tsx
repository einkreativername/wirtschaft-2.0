import { useState, type FormEvent } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../lib/auth-context.js';
import { ApiError } from '../../lib/api.js';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { Label } from '../../components/ui/label.js';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '../../components/ui/card.js';
import { toast } from 'sonner';

export function SignUpPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteCode = searchParams.get('invite') ?? undefined;
  const { register } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register(email, password, firstName, inviteCode);
      const msg = inviteCode ? 'Willkommen! 5€ Bonus auf deinem Konto.' : 'Willkommen bei WIRtschaft!';
      toast.success(msg);
      navigate('/onboarding');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Registrierung fehlgeschlagen';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container flex items-center justify-center min-h-[calc(100vh-4rem)] py-12">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Account erstellen</CardTitle>
          {inviteCode && (
            <div
              className="mt-2 p-2 bg-primary/10 border border-primary/20 rounded text-xs flex items-center gap-2"
              data-testid="invite-banner"
            >
              <span className="material-symbols-outlined text-primary text-sm">redeem</span>
              <span>Mit Invite-Code <code className="font-mono font-bold">{inviteCode}</code> registriert — du erhältst <strong>5€ Bonus</strong>!</span>
            </div>
          )}
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">Vorname</Label>
              <Input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                minLength={1}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'signup-error' : undefined}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">E-Mail</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'signup-error' : undefined}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Passwort (min. 8 Zeichen)</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'signup-error' : undefined}
              />
            </div>
            {error && <p id="signup-error" role="alert" className="text-sm text-destructive">{error}</p>}
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Lädt...' : 'Registrieren'}
            </Button>
            <p className="text-sm text-muted-foreground">
              Bereits ein Konto? <Link to="/signin" className="text-primary hover:underline">Anmelden</Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
