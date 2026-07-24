import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/lib/auth-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface PickupLocation {
  id: number;
  name: string;
  addressStreet: string;
  addressCity: string;
  addressZip: string;
  isActive: boolean;
}

export function GroupPickupLocations() {
  const { groupId } = useParams<{ groupId: string }>();
  const { api } = useAuth();
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', addressStreet: '', addressCity: '', addressZip: '', latitude: '47.66', longitude: '9.18' });

  const { data, isLoading } = useQuery({
    queryKey: ['pickup-locations', groupId],
    queryFn: () => api.request<{ locations: PickupLocation[] }>(`/groups/${groupId}/pickup-locations`),
    enabled: !!groupId,
  });

  const create = useMutation({
    mutationFn: (input: typeof formData) =>
      api.request(`/groups/${groupId}/pickup-locations`, { method: 'POST', body: JSON.stringify({
        ...input,
        latitude: Number(input.latitude),
        longitude: Number(input.longitude),
      }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pickup-locations', groupId] });
      setShowForm(false);
      setFormData({ name: '', addressStreet: '', addressCity: '', addressZip: '', latitude: '47.66', longitude: '9.18' });
    },
  });

  if (isLoading) return <div className="container py-8"><Skeleton className="h-96" /></div>;

  const locations = data?.locations ?? [];

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <Link to={`/groups/${groupId}/dashboard`} className="text-sm text-muted-foreground inline-flex items-center mb-4">
        <span className="material-symbols-outlined text-base mr-1">arrow_back</span>
        Zurück
      </Link>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Abholstandorte</h1>
        <Button onClick={() => setShowForm(!showForm)} data-testid="new-location-button">
          <span className="material-symbols-outlined text-base mr-1">add</span>
          Neue Location
        </Button>
      </div>

      {showForm && (
        <Card className="mb-4">
          <CardContent className="pt-6">
            <form
              onSubmit={(e) => { e.preventDefault(); create.mutate(formData); }}
              className="space-y-3"
              data-testid="location-form"
            >
              <div>
                <Label htmlFor="loc-name">Name</Label>
                <Input id="loc-name" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} data-testid="loc-name" />
              </div>
              <div>
                <Label htmlFor="loc-street">Straße</Label>
                <Input id="loc-street" required value={formData.addressStreet} onChange={(e) => setFormData({ ...formData, addressStreet: e.target.value })} data-testid="loc-street" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="loc-zip">PLZ</Label>
                  <Input id="loc-zip" required value={formData.addressZip} onChange={(e) => setFormData({ ...formData, addressZip: e.target.value })} data-testid="loc-zip" />
                </div>
                <div>
                  <Label htmlFor="loc-city">Stadt</Label>
                  <Input id="loc-city" required value={formData.addressCity} onChange={(e) => setFormData({ ...formData, addressCity: e.target.value })} data-testid="loc-city" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="loc-lat">Latitude</Label>
                  <Input id="loc-lat" type="number" step="any" value={formData.latitude} onChange={(e) => setFormData({ ...formData, latitude: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="loc-lng">Longitude</Label>
                  <Input id="loc-lng" type="number" step="any" value={formData.longitude} onChange={(e) => setFormData({ ...formData, longitude: e.target.value })} />
                </div>
              </div>
              <Button type="submit" disabled={create.isPending} data-testid="loc-save">Speichern</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {locations.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <p>Noch keine Abholstandorte.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2" data-testid="locations-list">
          {locations.map((loc) => (
            <Card key={loc.id} data-testid={`location-row-${loc.id}`}>
              <CardContent className="p-4 flex items-center gap-4">
                <span className="material-symbols-outlined text-primary">storefront</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{loc.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {loc.addressStreet}, {loc.addressZip} {loc.addressCity}
                  </p>
                </div>
                <Badge variant={loc.isActive ? 'default' : 'secondary'}>
                  {loc.isActive ? 'Aktiv' : 'Inaktiv'}
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
