import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/auth-context.js';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../components/ui/button.js';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card.js';
import { UserAuraForm } from '../../components/branding/UserAuraForm.js';
import { ApiError } from '../../lib/api.js';

const MAX_AVATAR_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_BIO = 500;

export function ProfilePage() {
  const { user, api, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [bio, setBio] = useState('');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarData, setAvatarData] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const updateProfile = useMutation({
    mutationFn: (data: { firstName?: string; lastName?: string; bio?: string; image?: string }) =>
      api.request('/users/me', { method: 'PATCH', body: JSON.stringify(data) }),
    onSuccess: async () => {
      await refreshUser();
      qc.invalidateQueries({ queryKey: ['user'] });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    },
    onError: (err: unknown) =>
      setError(err instanceof ApiError ? err.message : 'Speichern fehlgeschlagen'),
  });

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_AVATAR_SIZE) {
      setError('Avatar zu groß (max 5MB)');
      return;
    }
    if (!file.type.startsWith('image/')) {
      setError('Nur Bilddateien erlaubt');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setAvatarPreview(dataUrl);
      setAvatarData(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const data: { firstName: string; lastName: string; bio: string; image?: string } = {
      firstName,
      lastName,
      bio,
    };
    if (avatarData) data.image = avatarData;
    updateProfile.mutate(data);
  }

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  if (!user) return null;

  const currentAvatar = avatarPreview ?? user.image ?? null;

  return (
    <div className="container py-12 max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold">Mein Profil</h1>

      <form onSubmit={handleSave}>
        <Card>
          <CardHeader>
            <CardTitle>Persönliche Daten</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Avatar */}
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="relative h-20 w-20 rounded-full overflow-hidden border-2 border-dashed border-muted-foreground/30 hover:border-primary transition-colors group"
                data-testid="avatar-button"
              >
                {currentAvatar ? (
                  <img src={currentAvatar} alt="Avatar" className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full bg-muted flex items-center justify-center">
                    <span className="material-symbols-outlined text-3xl text-muted-foreground group-hover:text-primary">person</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <span className="material-symbols-outlined text-white">edit</span>
                </div>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
                data-testid="avatar-input"
              />
              <div className="flex-1 text-sm text-muted-foreground">
                <p>Klicke auf das Bild, um einen Avatar hochzuladen.</p>
                <p>JPG, PNG oder WebP. Max 5MB.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-muted-foreground">Vorname</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  maxLength={64}
                  className="w-full h-9 px-3 mt-1 rounded-md border border-input bg-background text-sm"
                  data-testid="profile-firstname"
                />
              </div>
              <div>
                <label className="text-sm text-muted-foreground">Nachname</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  maxLength={64}
                  className="w-full h-9 px-3 mt-1 rounded-md border border-input bg-background text-sm"
                  data-testid="profile-lastname"
                />
              </div>
            </div>

            <div>
              <label className="text-sm text-muted-foreground">Bio (max 500 Zeichen)</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={MAX_BIO}
                rows={3}
                placeholder="Erzähl uns etwas über dich..."
                className="w-full px-3 py-2 mt-1 rounded-md border border-input bg-background text-sm"
                data-testid="profile-bio"
              />
              <p className="text-xs text-muted-foreground mt-1">{bio.length} / {MAX_BIO}</p>
            </div>

            {error && <p className="text-sm text-destructive" data-testid="profile-error">{error}</p>}
            {success && <p className="text-sm text-green-600" data-testid="profile-success">Profil gespeichert ✓</p>}

            <Button type="submit" disabled={updateProfile.isPending} data-testid="profile-save">
              {updateProfile.isPending ? 'Speichere…' : 'Speichern'}
            </Button>
          </CardContent>
        </Card>
      </form>

      <Card>
        <CardHeader>
          <CardTitle>Konto</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="text-muted-foreground">E-Mail</p>
          <p>{user.email}</p>
          <p className="text-muted-foreground mt-2">Rolle</p>
          <p>{user.role}</p>
        </CardContent>
      </Card>

      {/* Welle 10: Digital-Dorf-Aura (Privacy-Settings) — nur für MUNICIPAL oder Dorflife-Mitarbeiter (Welle 12 #W12-6 Fix) */}
      {(user.role === 'MUNICIPAL' || user.dorflifeEmployeeId) && <UserAuraForm />}

      {/* Welle 8-03: Invite-Awards / Referral-Code */}
      {user.referralCode && (
        <Card data-testid="invite-card">
          <CardHeader>
            <CardTitle>Freunde einladen</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Teile deinen Code und erhalte <strong>5€ Guthaben</strong> für jede geworbene Person.
            </p>
            <div className="flex items-center gap-2">
              <code
                className="flex-1 px-3 py-2 bg-muted rounded text-sm font-mono"
                data-testid="invite-code"
              >
                {user.referralCode}
              </code>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const url = `${window.location.origin}/signup?invite=${user.referralCode}`;
                  navigator.clipboard?.writeText(url);
                }}
                data-testid="invite-copy"
              >
                <span className="material-symbols-outlined mr-1 text-base">content_copy</span>
                Link kopieren
              </Button>
            </div>
            {user.inviteCreditsCents != null && user.inviteCreditsCents > 0 && (
              <p className="text-sm text-primary font-medium" data-testid="invite-credits">
                Guthaben: {(user.inviteCreditsCents / 100).toFixed(2)} €
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <Button variant="destructive" onClick={handleLogout} className="w-full sm:w-auto">
        Abmelden
      </Button>
    </div>
  );
}
