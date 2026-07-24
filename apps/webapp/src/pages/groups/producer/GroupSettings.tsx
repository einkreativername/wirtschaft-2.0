import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useGroup, useUpdateGroup } from '@/lib/groups';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

const SUBCATEGORIES = [
  '', 'LANDWIRTSCHAFT', 'HANDWERK', 'HAUSVERWALTUNG', 'DIENSTLEISTUNG', 'GASTRO', 'GESUNDHEIT', 'BILDUNG', 'SONSTIGE',
] as const;

export function GroupSettings() {
  const { groupId } = useParams<{ groupId: string }>();
  const { data: group, isLoading } = useGroup(groupId!);
  const update = useUpdateGroup();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    subcategory: '',
    addressStreet: '',
    addressCity: '',
    addressZip: '',
    latitude: '',
    longitude: '',
  });

  useEffect(() => {
    if (group) {
      // Note: group endpoint may not return all fields; client fetches what's available
      setFormData((prev) => ({ ...prev, name: group.name ?? '' }));
    }
  }, [group]);

  if (isLoading) return <div className="container py-8"><Skeleton className="h-96" /></div>;
  if (!group) return <p className="container py-8">Group nicht gefunden.</p>;

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <Link to={`/groups/${groupId}/dashboard`} className="text-sm text-muted-foreground inline-flex items-center mb-4">
        <span className="material-symbols-outlined text-base mr-1">arrow_back</span>
        Zurück
      </Link>
      <h1 className="text-3xl font-bold mb-6">Group-Einstellungen</h1>

      <Card>
        <CardContent className="pt-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              update.mutate({
                groupId: Number(groupId),
                data: {
                  name: formData.name || undefined,
                  description: formData.description || undefined,
                  subcategory: (formData.subcategory || undefined) as 'LANDWIRTSCHAFT' | 'HANDWERK' | 'HAUSVERWALTUNG' | 'DIENSTLEISTUNG' | 'GASTRO' | 'GESUNDHEIT' | 'BILDUNG' | 'SONSTIGE' | undefined,
                  addressStreet: formData.addressStreet || undefined,
                  addressCity: formData.addressCity || undefined,
                  addressZip: formData.addressZip || undefined,
                  latitude: formData.latitude ? Number(formData.latitude) : undefined,
                  longitude: formData.longitude ? Number(formData.longitude) : undefined,
                },
              });
            }}
            className="space-y-4"
            data-testid="group-settings-form"
          >
            <div>
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                data-testid="settings-name"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="subcategory">Unterkategorie</Label>
              <select
                id="subcategory"
                data-testid="settings-subcategory"
                value={formData.subcategory}
                onChange={(e) => setFormData({ ...formData, subcategory: e.target.value })}
                className="h-10 w-full rounded-md border border-input bg-background px-3"
              >
                {SUBCATEGORIES.map((s) => (
                  <option key={s} value={s}>{s || 'Keine'}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="description">Beschreibung</Label>
              <Input
                id="description"
                data-testid="settings-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <Label htmlFor="street">Straße</Label>
                <Input
                  id="street"
                  data-testid="settings-street"
                  value={formData.addressStreet}
                  onChange={(e) => setFormData({ ...formData, addressStreet: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="zip">PLZ</Label>
                <Input
                  id="zip"
                  data-testid="settings-zip"
                  value={formData.addressZip}
                  onChange={(e) => setFormData({ ...formData, addressZip: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="city">Stadt</Label>
              <Input
                id="city"
                data-testid="settings-city"
                value={formData.addressCity}
                onChange={(e) => setFormData({ ...formData, addressCity: e.target.value })}
              />
            </div>
            <Button type="submit" disabled={update.isPending} data-testid="settings-save">
              Speichern
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
