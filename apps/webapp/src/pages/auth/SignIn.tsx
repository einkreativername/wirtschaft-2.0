import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../lib/auth-context.js';
import { ApiError } from '../../lib/api.js';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { Label } from '../../components/ui/label.js';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '../../components/ui/card.js';
import { DemoLoginButton } from '../../components/auth/DemoLoginButton.js';
import { toast } from 'sonner';

export function SignInPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success('Willkommen zurück!');
      navigate(user.onboarded ? '/discover' : '/onboarding');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Anmeldung fehlgeschlagen';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container flex items-center justify-center min-h-[calc(100vh-4rem)] py-12">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Willkommen zurück</CardTitle>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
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
                aria-describedby={error ? 'signin-error' : undefined}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Passwort</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="current-password"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'signin-error' : undefined}
              />
            </div>
            {error && <p id="signin-error" role="alert" className="text-sm text-destructive">{error}</p>}
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Lädt...' : 'Anmelden'}
            </Button>
            <p className="text-sm text-muted-foreground">
              Noch kein Konto? <Link to="/signup" className="text-primary hover:underline">Registrieren</Link>
            </p>
            <DemoLoginButton />
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
