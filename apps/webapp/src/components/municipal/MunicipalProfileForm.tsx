import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card.js';
import { Button } from '../ui/button.js';
import { Input } from '../ui/input.js';
import { Badge } from '../ui/badge.js';
import {
  useMunicipalProfile,
  useUpdateMunicipalProfile,
  type MunicipalProfile,
} from '../../lib/municipal.js';
import { ApiError } from '../../lib/api.js';

const GERMAN_STATES = [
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

export function MunicipalProfileForm() {
  const { data, isLoading, isError } = useMunicipalProfile();
  const update = useUpdateMunicipalProfile();
  const profile: MunicipalProfile | null = data?.profile ?? null;

  const [municipality, setMunicipality] = useState('');
  const [municipalityCode, setMunicipalityCode] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('BW');
  const [contactPerson, setContactPerson] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [phoneOffice, setPhoneOffice] = useState('');
  const [department, setDepartment] = useState('');
  const [zipInput, setZipInput] = useState('');
  const [zipCodes, setZipCodes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (profile) {
      setMunicipality(profile.municipality);
      setMunicipalityCode(profile.municipalityCode ?? '');
      setDistrict(profile.district ?? '');
      setState(profile.state ?? 'BW');
      setContactPerson(profile.contactPerson ?? '');
      setContactEmail(profile.contactEmail ?? '');
      setContactPhone(profile.contactPhone ?? '');
      setPhoneOffice(profile.phoneOffice ?? '');
      setDepartment(profile.department ?? '');
      setZipCodes(profile.serviceZipCodes ?? []);
    }
  }, [profile]);

  function addZip() {
    const z = zipInput.trim();
    if (!/^\d{5}$/.test(z)) {
      setError(`Ungültige PLZ: ${z} (muss 5 Ziffern sein)`);
      return;
    }
    if (zipCodes.includes(z)) {
      setError(`PLZ ${z} ist bereits hinzugefügt`);
      return;
    }
    setZipCodes([...zipCodes, z]);
    setZipInput('');
    setError(null);
  }

  function removeZip(z: string) {
    setZipCodes(zipCodes.filter((x) => x !== z));
  }

  async function save() {
    setError(null);
    setSuccess(false);
    try {
      await update.mutateAsync({
        municipality,
        municipalityCode: municipalityCode.trim() || null,
        district: district.trim() || null,
        state,
        contactPerson: contactPerson.trim() || null,
        contactEmail: contactEmail.trim() || null,
        contactPhone: contactPhone.trim() || null,
        phoneOffice: phoneOffice.trim() || null,
        department: department.trim() || null,
        serviceZipCodes: zipCodes,
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Speichern fehlgeschlagen');
    }
  }

  if (isLoading) return <p className="text-sm text-muted-foreground">Lade Profil…</p>;
  if (isError) return <p className="text-sm text-destructive">Profil konnte nicht geladen werden.</p>;

  return (
    <Card data-testid="municipal-profile-form">
      <CardHeader>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="material-symbols-outlined text-primary">account_balance</span>
          <CardTitle>Kommune-Profil</CardTitle>
          {profile?.isVerified ? (
            <Badge variant="success">verifiziert</Badge>
          ) : (
            <Badge variant="warning">unverifiziert</Badge>
          )}
          {profile?.pilotRegionId && (
            <Badge variant="outline">Pilot-Region #{profile.pilotRegionId}</Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Diese Daten sind für Bürger, Erzeuger und Dorflife-Team sichtbar.
          PLZ-Liste bestimmt deine Service-Region.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-muted-foreground" htmlFor="muni-name">
              Kommune / Gemeinde *
            </label>
            <Input
              id="muni-name"
              value={municipality}
              onChange={(e) => setMunicipality(e.target.value)}
              required
              minLength={2}
              maxLength={128}
              data-testid="muni-municipality"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground" htmlFor="muni-code">
              Gemeindekennzahl
            </label>
            <Input
              id="muni-code"
              value={municipalityCode}
              onChange={(e) => setMunicipalityCode(e.target.value)}
              placeholder="z.B. 08335000"
              maxLength={16}
              data-testid="muni-code"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-muted-foreground" htmlFor="muni-district">
              Landkreis
            </label>
            <Input
              id="muni-district"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="z.B. Konstanz"
              maxLength={128}
              data-testid="muni-district"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground" htmlFor="muni-state">
              Bundesland
            </label>
            <select
              id="muni-state"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={state ?? 'BW'}
              onChange={(e) => setState(e.target.value)}
              data-testid="muni-state"
            >
              {GERMAN_STATES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-muted-foreground" htmlFor="muni-dept">
            Abteilung / Dezernat
          </label>
          <Input
            id="muni-dept"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="z.B. Wirtschaftsförderung"
            maxLength={128}
            data-testid="muni-department"
          />
        </div>

        <fieldset className="space-y-2 border-t pt-4">
          <legend className="text-sm font-semibold">Kontakt</legend>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground" htmlFor="muni-person">
                Ansprechpartner:in
              </label>
              <Input
                id="muni-person"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="Vor- und Nachname"
                maxLength={128}
                data-testid="muni-contact-person"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground" htmlFor="muni-email">
                E-Mail
              </label>
              <Input
                id="muni-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="wirtschaft@konstanz.de"
                maxLength={255}
                data-testid="muni-contact-email"
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground" htmlFor="muni-phone">
                Telefon (mobil)
              </label>
              <Input
                id="muni-phone"
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+49 7531 …"
                maxLength={32}
                data-testid="muni-contact-phone"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground" htmlFor="muni-phone-office">
                Telefon (Büro)
              </label>
              <Input
                id="muni-phone-office"
                type="tel"
                value={phoneOffice}
                onChange={(e) => setPhoneOffice(e.target.value)}
                placeholder="07531 800-0"
                maxLength={32}
                data-testid="muni-phone-office"
              />
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-2 border-t pt-4">
          <legend className="text-sm font-semibold">Service-Region (PLZ)</legend>
          <div className="flex gap-2">
            <Input
              value={zipInput}
              onChange={(e) => setZipInput(e.target.value)}
              placeholder="5-stellige PLZ"
              maxLength={5}
              className="max-w-[160px]"
              data-testid="muni-zip-input"
              onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addZip();
                }
              }}
            />
            <Button type="button" onClick={addZip} variant="outline" data-testid="muni-zip-add">
              <span className="material-symbols-outlined text-sm mr-1">add</span>
              PLZ hinzufügen
            </Button>
          </div>
          {zipCodes.length > 0 && (
            <div className="flex flex-wrap gap-2" data-testid="muni-zip-list">
              {zipCodes.map((z) => (
                <Badge key={z} variant="outline" className="gap-1 px-2 py-1">
                  {z}
                  <button
                    type="button"
                    onClick={() => removeZip(z)}
                    className="text-muted-foreground hover:text-destructive"
                    aria-label={`PLZ ${z} entfernen`}
                    data-testid={`muni-zip-remove-${z}`}
                  >
                    <span className="material-symbols-outlined text-sm">close</span>
                  </button>
                </Badge>
              ))}
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            {zipCodes.length === 0
              ? 'Noch keine PLZ hinterlegt. Wird für die Dorflife-Sichtbarkeit verwendet.'
              : `${zipCodes.length} PLZ in Service-Region.`}
          </p>
        </fieldset>

        {error && (
          <p className="text-sm text-destructive" data-testid="muni-error">
            {error}
          </p>
        )}
        {success && (
          <p className="text-sm text-success" data-testid="muni-success">
            Kommune-Profil gespeichert.
          </p>
        )}

        <div className="flex gap-2 pt-2">
          <Button onClick={save} disabled={update.isPending} data-testid="muni-save">
            {update.isPending ? 'Speichere…' : 'Kommune-Profil speichern'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
