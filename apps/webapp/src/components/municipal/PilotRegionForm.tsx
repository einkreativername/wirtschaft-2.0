import { useEffect, useState } from 'react';
import { Input } from '../ui/input.js';
import { Button } from '../ui/button.js';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card.js';
import { useCreatePilot, useUpdatePilot, type PilotRegion } from '../../lib/municipal.js';

interface PilotRegionFormProps {
  pilot: PilotRegion | null;
  onSuccess?: (pilot: PilotRegion) => void;
}

const STATES = [
  { value: 'BW', label: 'Baden-Württemberg' },
  { value: 'BY', label: 'Bayern' },
  { value: 'BE', label: 'Berlin' },
  { value: 'BB', label: 'Brandenburg' },
  { value: 'HB', label: 'Bremen' },
  { value: 'HH', label: 'Hamburg' },
  { value: 'HE', label: 'Hessen' },
  { value: 'MV', label: 'Mecklenburg-Vorpommern' },
  { value: 'NI', label: 'Niedersachsen' },
  { value: 'NW', label: 'Nordrhein-Westfalen' },
  { value: 'RP', label: 'Rheinland-Pfalz' },
  { value: 'SL', label: 'Saarland' },
  { value: 'SN', label: 'Sachsen' },
  { value: 'ST', label: 'Sachsen-Anhalt' },
  { value: 'SH', label: 'Schleswig-Holstein' },
  { value: 'TH', label: 'Thüringen' },
];

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export function PilotRegionForm({ pilot, onSuccess }: PilotRegionFormProps) {
  const isEdit = !!pilot;
  const [name, setName] = useState(pilot?.name ?? '');
  const [slug, setSlug] = useState(pilot?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(false);
  const [state, setState] = useState(pilot?.state ?? 'BW');
  const [population, setPopulation] = useState<string>(pilot?.population?.toString() ?? '');
  const [areaKm2, setAreaKm2] = useState<string>(pilot?.areaKm2?.toString() ?? '');
  const [notes, setNotes] = useState(pilot?.notes ?? '');
  const [offlineGuaranteeHours, setOfflineHours] = useState<number>(pilot?.offlineGuaranteeHours ?? 48);
  const [dataResidency, setDataResidency] = useState(pilot?.dataResidency ?? true);
  const [latitude, setLatitude] = useState<string>(pilot?.latitude?.toString() ?? '');
  const [longitude, setLongitude] = useState<string>(pilot?.longitude?.toString() ?? '');
  const [error, setError] = useState<string | null>(null);

  const create = useCreatePilot();
  const update = useUpdatePilot();
  const mutation = isEdit ? update : create;
  const busy = mutation.isPending;

  useEffect(() => {
    if (!slugTouched) setSlug(slugify(name));
  }, [name, slugTouched]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const payload = {
      name: name.trim(),
      slug: slug.trim(),
      state,
      population: population ? Number(population) : undefined,
      areaKm2: areaKm2 ? Number(areaKm2) : undefined,
      notes: notes.trim() || undefined,
      offlineGuaranteeHours,
      dataResidency,
      latitude: latitude ? Number(latitude) : undefined,
      longitude: longitude ? Number(longitude) : undefined,
    };
    try {
      if (isEdit && pilot) {
        const result = await update.mutateAsync({ id: pilot.id, ...payload });
        onSuccess?.(result.pilot);
      } else {
        const result = await create.mutateAsync(payload);
        onSuccess?.(result.pilot);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Speichern fehlgeschlagen');
    }
  }

  return (
    <Card data-testid="pilot-region-form">
      <CardHeader>
        <CardTitle>{isEdit ? 'Pilot-Region bearbeiten' : 'Pilot-Region registrieren'}</CardTitle>
        <p className="text-sm text-muted-foreground">
          Eine Pilot-Region registriert deine Kommune für das Digital-Dorf-Programm.
          Nach dem Antrag prüft das Dorflife-Team und schaltet deine Kommune frei.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="pilot-name" className="text-xs font-semibold text-muted-foreground">
              Name der Region / Kommune
            </label>
            <Input
              id="pilot-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="z.B. Konstanz"
              required
              minLength={2}
              maxLength={128}
              data-testid="pilot-name"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pilot-slug" className="text-xs font-semibold text-muted-foreground">
                Slug
              </label>
              <Input
                id="pilot-slug"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugTouched(true);
                }}
                placeholder="konstanz"
                pattern="^[a-z0-9-]{2,64}$"
                required
                data-testid="pilot-slug"
              />
            </div>
            <div>
              <label htmlFor="pilot-state" className="text-xs font-semibold text-muted-foreground">
                Bundesland
              </label>
              <select
                id="pilot-state"
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={state}
                onChange={(e) => setState(e.target.value)}
                data-testid="pilot-state"
              >
                {STATES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pilot-pop" className="text-xs font-semibold text-muted-foreground">
                Einwohner
              </label>
              <Input
                id="pilot-pop"
                type="number"
                min={1}
                value={population}
                onChange={(e) => setPopulation(e.target.value)}
                placeholder="85000"
                data-testid="pilot-population"
              />
            </div>
            <div>
              <label htmlFor="pilot-area" className="text-xs font-semibold text-muted-foreground">
                Fläche (km²)
              </label>
              <Input
                id="pilot-area"
                type="number"
                step="0.1"
                min={0}
                value={areaKm2}
                onChange={(e) => setAreaKm2(e.target.value)}
                placeholder="55.3"
                data-testid="pilot-area"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pilot-lat" className="text-xs font-semibold text-muted-foreground">
                Latitude
              </label>
              <Input
                id="pilot-lat"
                type="number"
                step="0.0001"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="47.6597"
                data-testid="pilot-lat"
              />
            </div>
            <div>
              <label htmlFor="pilot-lng" className="text-xs font-semibold text-muted-foreground">
                Longitude
              </label>
              <Input
                id="pilot-lng"
                type="number"
                step="0.0001"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="9.4755"
                data-testid="pilot-lng"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pilot-offline" className="text-xs font-semibold text-muted-foreground">
              Offline-Garantie (Stunden)
            </label>
            <Input
              id="pilot-offline"
              type="number"
              min={0}
              max={168}
              value={offlineGuaranteeHours}
              onChange={(e) => setOfflineHours(Number(e.target.value))}
              data-testid="pilot-offline"
            />
            <p className="text-xs text-muted-foreground mt-1">
              48h Standard. Edge-Cloud läuft mindestens so lange ohne globale Verbindung.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="pilot-residency"
              type="checkbox"
              checked={dataResidency}
              onChange={(e) => setDataResidency(e.target.checked)}
              data-testid="pilot-residency"
            />
            <label htmlFor="pilot-residency" className="text-sm">
              <span className="font-medium">Datenhoheit im Dorf</span>
              <span className="block text-xs text-muted-foreground">
                Sensible Transaktionsdaten verlassen den physischen Radius der Kommune nicht.
              </span>
            </label>
          </div>

          <div>
            <label htmlFor="pilot-notes" className="text-xs font-semibold text-muted-foreground">
              Notizen
            </label>
            <textarea
              id="pilot-notes"
              className="mt-1 flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              value={notes}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="z.B. Hauptansprechpartner, Edge-Node-Plan, Timeline…"
              data-testid="pilot-notes"
            />
          </div>

          {error && (
            <p className="text-sm text-destructive" data-testid="pilot-error">
              {error}
            </p>
          )}

          <div className="flex gap-2 pt-2">
            <Button type="submit" disabled={busy} data-testid="pilot-submit">
              {busy ? 'Speichere…' : isEdit ? 'Pilot-Region aktualisieren' : 'Pilot-Antrag einreichen'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
