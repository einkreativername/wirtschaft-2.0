import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../lib/auth-context.js';
import { Button } from '../../components/ui/button.js';
import { Card, CardContent } from '../../components/ui/card.js';
import { Input } from '../../components/ui/input.js';
import { Label } from '../../components/ui/label.js';
import { toast } from 'sonner';
import { cn } from '../../lib/cn.js';

type Role = 'CONSUMER' | 'MUNICIPAL' | 'BUSINESS';
const SUB_CATEGORIES = ['LANDWIRTSCHAFT', 'HANDWERK', 'HAUSVERWALTUNG', 'DIENSTLEISTUNG', 'GASTRO', 'GESUNDHEIT', 'BILDUNG', 'SONSTIGE'] as const;
type SubCategory = (typeof SUB_CATEGORIES)[number];

export function OnboardingWizard() {
  const navigate = useNavigate();
  const { api, setOnboarded, user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [step, setStep] = useState(1);

  // Admin / MUNICIPAL-Bypass: das Wizard ist für CONSUMER/BUSINESS, die eine Group
  // erstellen. Admins (oder MUNICIPAL ohne Pilot) brauchen den Flow nicht und
  // landen direkt im passenden Dashboard.
  useEffect(() => {
    if (user && user.role === 'ADMIN') {
      // Setze onboarded lokal, damit der AuthGuard uns nicht zurück-redirected
      setOnboarded();
      navigate('/admin', { replace: true });
    }
  }, [user, setOnboarded, navigate]);

  const role = (params.get('role') as Role | null) ?? null;
  const subcategory = (params.get('subcategory') as SubCategory | null) ?? null;
  const lat = 53.9;
  const lng = 13.05;

  // Free-text fields use local state rather than syncing every keystroke to the
  // URL: routing setSearchParams() through each onChange raced with React's
  // render cycle on fast input and silently dropped all but the last keystroke.
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('');
  const [radiusKm, setRadiusKm] = useState(50);

  const [submitting, setSubmitting] = useState(false);

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  // Welle 12 #W12-3 Fix: Für CONSUMER ist der Profil/Group-Form (Step 2) Quatsch —
  // Konsumenten erstellen keinen "Hof". Step 1 → direkt zu Step 3 (Standort).
  function handleContinue() {
    if (!role) return;
    if (role === 'CONSUMER') {
      setStep(3);
    } else {
      setStep(2);
    }
  }

  async function finish() {
    if (!role) return;
    setSubmitting(true);
    try {
      // Welle 12 #W12-3 Fix: CONSUMER erstellt keine Group. Nur BUSINESS/MUNICIPAL
      // posten /groups. Konsumenten setzen nur den onboarded-Flag.
      if (role !== 'CONSUMER') {
        await api.request('/groups', {
          method: 'POST',
          body: JSON.stringify({
            type: role,
            subcategory: role === 'BUSINESS' ? subcategory : undefined,
            name: name || 'Mein Profil',
            description: description || undefined,
            city: city || undefined,
            latitude: lat,
            longitude: lng,
          }),
        });
      }
      setOnboarded();
      toast.success('Onboarding abgeschlossen!');
      navigate('/discover');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Onboarding fehlgeschlagen';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container max-w-2xl py-12">
      <div className="mb-6">
        <p className="text-sm text-muted-foreground">Schritt {step} von 3</p>
        <div className="mt-2 h-2 w-full rounded-full bg-muted overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </div>

      {step === 1 && (
        <Card>
          <CardContent className="pt-6 space-y-4">
            <h2 className="text-2xl font-bold">Wer bist du?</h2>
            <div role="radiogroup" aria-label="Welche Rolle hast du?" className="grid gap-3 sm:grid-cols-3">
              {([
                { id: 'CONSUMER' as const, label: 'Konsument', icon: 'shopping_cart' },
                { id: 'MUNICIPAL' as const, label: 'Gemeinde', icon: 'account_balance' },
                { id: 'BUSINESS' as const, label: 'Unternehmen', icon: 'storefront' },
              ]).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={role === opt.id}
                  onClick={() => setParam('role', opt.id)}
                  className={cn(
                    'flex flex-col items-center gap-2 rounded-lg border-2 p-6 transition-all hover:scale-[1.02]',
                    role === opt.id ? 'border-primary bg-primary/5' : 'border-border',
                  )}
                  data-testid={`role-${opt.id}`}
                >
                  <span className="material-symbols-outlined text-3xl">{opt.icon}</span>
                  <span className="font-medium">{opt.label}</span>
                </button>
              ))}
            </div>
            {role === 'BUSINESS' && (
              <div className="space-y-2">
                <Label htmlFor="subcategory">Kategorie</Label>
                <select
                  id="subcategory"
                  value={subcategory ?? ''}
                  onChange={(e) => setParam('subcategory', e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="" disabled>Bitte wählen</option>
                  {SUB_CATEGORIES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex justify-end">
              <Button
                onClick={handleContinue}
                disabled={!role || (role === 'BUSINESS' && !subcategory)}
                data-testid="onboarding-step1-continue"
              >
                Weiter →
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Welle 12 #W12-3 Fix: Step 2 nur für BUSINESS/MUNICIPAL (Group-Erstellung).
          CONSUMER gehen direkt von Step 1 zu Step 3 (Standort). */}
      {step === 2 && role !== 'CONSUMER' && (
        <Card>
          <CardContent className="pt-6 space-y-4">
            <h2 className="text-2xl font-bold">{role === 'BUSINESS' ? 'Dein Betrieb' : 'Deine Gemeinde'}</h2>
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={role === 'BUSINESS' ? 'Hof Sonnenschein' : 'Gemeinde Konstanz'}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Beschreibung (optional)</Label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={role === 'BUSINESS' ? 'Bio aus Demmin seit 1987' : 'Wir versorgen 12.000 Einwohner:innen'}
              />
            </div>
            <div className="flex justify-between">
              <Button variant="ghost" onClick={() => setStep(1)}>← Zurück</Button>
              <Button onClick={() => setStep(3)} disabled={!name}>Weiter →</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardContent className="pt-6 space-y-4">
            <h2 className="text-2xl font-bold">Dein Standort</h2>
            <div className="space-y-2">
              <Label htmlFor="city">Stadt / Ort</Label>
              <Input
                id="city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Demmin"
              />
              <p className="text-xs text-muted-foreground">
                MVP: Wir nutzen Demmin als Default-Koordinaten. In der nächsten Version wird PLZ zu Koordinaten aufgelöst.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="radius">Suchradius (km)</Label>
              <Input
                id="radius"
                type="number"
                min={10}
                max={200}
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
              />
            </div>
            <div className="flex justify-between">
              <Button variant="ghost" onClick={() => setStep(2)}>← Zurück</Button>
              <Button onClick={finish} disabled={submitting}>
                {submitting ? 'Speichert...' : 'Fertig →'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Escape-Hatch: MUNICIPAL/Admin-User, die versehentlich hier gelandet sind,
          können direkt in ihr passendes Dashboard springen ohne Group zu erstellen. */}
      {user && user.role !== 'CONSUMER' && user.role !== 'BUSINESS' && (
        <div className="mt-4 text-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setOnboarded();
              const dest = user.role === 'ADMIN' ? '/admin' : user.role === 'MUNICIPAL' ? '/municipal' : '/';
              navigate(dest, { replace: true });
            }}
            data-testid="onboarding-skip-to-dashboard"
          >
            Überspringen → {user.role === 'ADMIN' ? 'Admin' : 'Municipal'}-Dashboard
          </Button>
        </div>
      )}
    </div>
  );
}
