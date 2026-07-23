import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/auth-context.js';
import { Button } from '../../components/ui/button.js';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card.js';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  if (!user) return null;

  return (
    <div className="container py-12 max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Mein Profil</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-muted-foreground">Name</p>
          <p>{user.firstName} {user.lastName}</p>
          <p className="text-sm text-muted-foreground mt-4">E-Mail</p>
          <p>{user.email}</p>
          <p className="text-sm text-muted-foreground mt-4">Rolle</p>
          <p>{user.role}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Theme & Sprache</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Nutze die Toggles im Header, um Theme oder Brand zu wechseln.
        </CardContent>
      </Card>

      <Button variant="destructive" onClick={handleLogout} className="w-full sm:w-auto">
        Abmelden
      </Button>
    </div>
  );
}
