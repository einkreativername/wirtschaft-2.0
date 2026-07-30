import { useState } from 'react';
import { useAuth } from '../../lib/auth-context.js';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card.js';
import { Button } from '../ui/button.js';
import { Badge } from '../ui/badge.js';
import { ApiError } from '../../lib/api.js';

/**
 * UserAuraForm — Dorflife-spezifische Privacy-Settings.
 *
 * - Aura aktivieren/deaktivieren
 * - Aura-Visibility: OPT_IN (default), PUBLIC, PRIVATE
 * - Employee-ID (optional, für Dorflife-Team)
 */
interface AuraFormData {
  dorflifeAuraEnabled: boolean;
  dorflifeAuraVisibility: 'OPT_IN' | 'PUBLIC' | 'PRIVATE';
  dorflifeEmployeeId: string | null;
}

const VISIBILITY_OPTIONS: {
  value: AuraFormData['dorflifeAuraVisibility'];
  label: string;
  desc: string;
  icon: string;
}[] = [
  {
    value: 'OPT_IN',
    label: 'Opt-In (Standard)',
    desc: 'Du entscheidest pro Anfrage, ob deine Aura sichtbar wird.',
    icon: 'visibility',
  },
  {
    value: 'PUBLIC',
    label: 'Öffentlich',
    desc: 'Deine Aura ist für alle MUNICIPAL-Staff sichtbar.',
    icon: 'public',
  },
  {
    value: 'PRIVATE',
    label: 'Privat',
    desc: 'Niemand außer dir kann deine Aura sehen.',
    icon: 'lock',
  },
];

export function UserAuraForm() {
  const { user, api, refreshUser } = useAuth();
  const [auraEnabled, setAuraEnabled] = useState(user?.dorflifeAuraEnabled ?? true);
  const [visibility, setVisibility] = useState<AuraFormData['dorflifeAuraVisibility']>(
    (user?.dorflifeAuraVisibility as AuraFormData['dorflifeAuraVisibility']) ?? 'OPT_IN',
  );
  const [employeeId, setEmployeeId] = useState<string>(user?.dorflifeEmployeeId ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await api.request('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({
          dorflifeAuraEnabled: auraEnabled,
          dorflifeAuraVisibility: visibility,
          dorflifeEmployeeId: employeeId.trim() || null,
        }),
      });
      await refreshUser();
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Speichern fehlgeschlagen');
    } finally {
      setSaving(false);
    }
  }

  if (!user) return null;

  return (
    <Card data-testid="user-aura-form">
      <CardHeader>
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">visibility</span>
          <CardTitle>Digitale Aura — Datenschutz &amp; Sichtbarkeit</CardTitle>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Die Digitale Aura ist deine kontextuelle Identität: GPS, Verfügbarkeit, Status.
          Du entscheidest, wer welche Ringe sehen darf.
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-center gap-3">
          <input
            id="aura-enabled"
            type="checkbox"
            checked={auraEnabled}
            onChange={(e) => setAuraEnabled(e.target.checked)}
            className="h-5 w-5 rounded border-input text-primary"
            data-testid="aura-enabled"
          />
          <label htmlFor="aura-enabled" className="text-sm font-medium">
            Aura aktiv
            {auraEnabled ? (
              <Badge variant="success" className="ml-2">online</Badge>
            ) : (
              <Badge variant="secondary" className="ml-2">deaktiviert</Badge>
            )}
          </label>
        </div>

        <fieldset className="space-y-2" disabled={!auraEnabled}>
          <legend className="text-sm font-medium">Sichtbarkeit</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {VISIBILITY_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className={`flex flex-col gap-1 rounded-md border-2 p-3 cursor-pointer transition-colors ${
                  visibility === opt.value
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50'
                }`}
              >
                <input
                  type="radio"
                  name="aura-visibility"
                  value={opt.value}
                  checked={visibility === opt.value}
                  onChange={() => setVisibility(opt.value)}
                  className="sr-only"
                  data-testid={`aura-visibility-${opt.value}`}
                />
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-base">
                    {opt.icon}
                  </span>
                  <span className="text-sm font-semibold">{opt.label}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-snug">{opt.desc}</p>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="employee-id" className="text-sm font-medium">
            Dorflife-Employee-ID <span className="text-xs text-muted-foreground">(optional)</span>
          </label>
          <input
            id="employee-id"
            type="text"
            className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            maxLength={64}
            placeholder="z.B. dorf-12345"
            data-testid="aura-employee-id"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Wenn du Teil eines Dorflife-Teams bist, wird hier deine Mitarbeiter-ID hinterlegt.
          </p>
        </div>

        {error && (
          <p className="text-sm text-destructive" data-testid="aura-error">
            {error}
          </p>
        )}
        {success && (
          <p className="text-sm text-success" data-testid="aura-success">
            Aura-Settings gespeichert.
          </p>
        )}

        <Button
          onClick={save}
          disabled={saving}
          data-testid="aura-save"
        >
          {saving ? 'Speichere…' : 'Aura-Settings speichern'}
        </Button>
      </CardContent>
    </Card>
  );
}
