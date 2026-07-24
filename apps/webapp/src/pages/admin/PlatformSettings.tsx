import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { Label } from '../../components/ui/label.js';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { usePlatformSettings, useUpdatePlatformSettings } from '../../lib/admin.js';
import { ApiError } from '../../lib/api.js';

export function PlatformSettingsPage() {
  const { data, isLoading } = usePlatformSettings();
  const update = useUpdatePlatformSettings();

  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [betaSignupActive, setBetaSignupActive] = useState(true);
  const [defaultProducerRadiusKm, setRadius] = useState(50);
  const [welcomeMessage, setWelcome] = useState('');

  // Sync form once when server data first arrives (not on every referential change)
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    if (!data || hydrated) return;
    setMaintenanceMode(data.maintenanceMode);
    setBetaSignupActive(data.betaSignupActive);
    setRadius(data.defaultProducerRadiusKm);
    setWelcome(data.welcomeMessage);
    setHydrated(true);
  }, [data, hydrated]);

  function onSave(e: React.FormEvent) {
    e.preventDefault();
    update.mutate(
      { maintenanceMode, betaSignupActive, defaultProducerRadiusKm, welcomeMessage },
      {
        onSuccess: () => toast.success('Einstellungen gespeichert'),
        onError: (err) =>
          toast.error(err instanceof ApiError ? err.message : 'Speichern fehlgeschlagen'),
      },
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl" data-testid="platform-settings">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <Link to="/admin" className="hover:text-foreground">
              Admin
            </Link>
            <span>/</span>
            <span>Settings</span>
          </div>
          <h1 className="text-3xl font-bold">Platform-Settings</h1>
        </div>
        <Button asChild variant="outline">
          <Link to="/admin">← Dashboard</Link>
        </Button>
      </div>

      {isLoading || !data ? (
        <Skeleton className="h-64" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Globale Schalter</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-6" onSubmit={onSave} data-testid="settings-form">
              <label className="flex items-center justify-between gap-4">
                <span>
                  <span className="font-medium block">Maintenance-Mode</span>
                  <span className="text-sm text-muted-foreground">
                    Plattform als wartend markieren (öffentlich sichtbar)
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                  data-testid="setting-maintenance"
                  className="h-5 w-5"
                />
              </label>

              <label className="flex items-center justify-between gap-4">
                <span>
                  <span className="font-medium block">Beta-Signup aktiv</span>
                  <span className="text-sm text-muted-foreground">
                    Formular auf der Landing-Page akzeptiert Anmeldungen
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={betaSignupActive}
                  onChange={(e) => setBetaSignupActive(e.target.checked)}
                  data-testid="setting-beta"
                  className="h-5 w-5"
                />
              </label>

              <div className="space-y-2">
                <Label htmlFor="radius">Default-Producer-Radius (km)</Label>
                <Input
                  id="radius"
                  type="number"
                  min={1}
                  max={500}
                  value={defaultProducerRadiusKm}
                  onChange={(e) => setRadius(Number(e.target.value))}
                  data-testid="setting-radius"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="welcome">Welcome-Message</Label>
                <textarea
                  id="welcome"
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={welcomeMessage}
                  onChange={(e) => setWelcome(e.target.value)}
                  data-testid="setting-welcome"
                />
              </div>

              <Button type="submit" disabled={update.isPending} data-testid="settings-save">
                {update.isPending ? 'Speichern…' : 'Speichern'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
