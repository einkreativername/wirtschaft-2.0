import { useEffect, useState } from 'react';
import { Input } from '../ui/input.js';
import { Button } from '../ui/button.js';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card.js';
import {
  useCreateEdgeNode,
  useUpdateEdgeNode,
  type EdgeNode,
  type EdgeNodeType,
} from '../../lib/municipal.js';

interface EdgeNodeFormProps {
  pilotRegionId: number;
  node: EdgeNode | null;
  onSuccess?: (node: EdgeNode) => void;
  onCancel?: () => void;
}

const NODE_TYPES: { value: EdgeNodeType; label: string; desc: string }[] = [
  { value: 'LEAF', label: 'LEAF', desc: 'Straßenlaterne — direkter Endpunkt' },
  { value: 'CLUSTER_HEAD', label: 'CLUSTER_HEAD', desc: 'Hofladen / Abholstation' },
  { value: 'MUNICIPAL', label: 'MUNICIPAL', desc: 'Rathaus — Hauptknoten' },
];

export function EdgeNodeForm({ pilotRegionId, node, onSuccess, onCancel }: EdgeNodeFormProps) {
  const isEdit = !!node;
  const [name, setName] = useState(node?.name ?? '');
  const [nodeType, setNodeType] = useState<EdgeNodeType>(node?.nodeType ?? 'LEAF');
  const [hardwareId, setHardwareId] = useState(node?.hardwareId ?? '');
  const [ipAddress, setIpAddress] = useState(node?.ipAddress ?? '');
  const [macAddress, setMacAddress] = useState(node?.macAddress ?? '');
  const [address, setAddress] = useState(node?.address ?? '');
  const [latitude, setLatitude] = useState<string>(node?.latitude?.toString() ?? '');
  const [longitude, setLongitude] = useState<string>(node?.longitude?.toString() ?? '');
  const [firmwareVersion, setFirmwareVersion] = useState(node?.firmwareVersion ?? '');
  const [storageGb, setStorageGb] = useState<string>(node?.storageGb?.toString() ?? '');
  const [ramMb, setRamMb] = useState<string>(node?.ramMb?.toString() ?? '');
  const [notes, setNotes] = useState(node?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  const create = useCreateEdgeNode();
  const update = useUpdateEdgeNode();
  const mutation = isEdit ? update : create;
  const busy = mutation.isPending;

  useEffect(() => {
    if (!isEdit && nodeType === 'MUNICIPAL' && !name) {
      setName('Rathaus (Edge-Municipal)');
    }
  }, [nodeType, name, isEdit]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const payload = {
      pilotRegionId,
      name: name.trim(),
      nodeType,
      hardwareId: hardwareId.trim() || undefined,
      ipAddress: ipAddress.trim() || undefined,
      macAddress: macAddress.trim() || undefined,
      address: address.trim() || undefined,
      firmwareVersion: firmwareVersion.trim() || undefined,
      latitude: latitude ? Number(latitude) : undefined,
      longitude: longitude ? Number(longitude) : undefined,
      storageGb: storageGb ? Number(storageGb) : undefined,
      ramMb: ramMb ? Number(ramMb) : undefined,
      notes: notes.trim() || undefined,
    };
    try {
      if (isEdit && node) {
        const result = await update.mutateAsync({ id: node.id, ...payload });
        onSuccess?.(result.node);
      } else {
        const result = await create.mutateAsync(payload);
        onSuccess?.(result.node);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Speichern fehlgeschlagen');
    }
  }

  return (
    <Card data-testid="edge-node-form">
      <CardHeader>
        <CardTitle>{isEdit ? 'Edge-Node bearbeiten' : 'Edge-Node registrieren'}</CardTitle>
        <p className="text-sm text-muted-foreground">
          Edge-Nodes sind die physische Compute-Infrastruktur vor Ort.
          Jeder Node sendet periodisch Heartbeats, damit die 48h-Offline-Garantie
          nachgewiesen werden kann.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground">Node-Typ</label>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {NODE_TYPES.map((t) => (
                <label
                  key={t.value}
                  className={`flex flex-col gap-1 rounded-md border-2 p-3 cursor-pointer transition-colors ${
                    nodeType === t.value ? 'border-primary bg-primary/5' : 'border-border'
                  }`}
                >
                  <input
                    type="radio"
                    name="nodeType"
                    value={t.value}
                    checked={nodeType === t.value}
                    onChange={() => setNodeType(t.value)}
                    className="sr-only"
                    data-testid={`edge-type-${t.value}`}
                  />
                  <span className="text-sm font-semibold">{t.label}</span>
                  <span className="text-xs text-muted-foreground">{t.desc}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="edge-name" className="text-xs font-semibold text-muted-foreground">
              Name
            </label>
            <Input
              id="edge-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="z.B. Rathaus Konstanz"
              required
              minLength={2}
              maxLength={128}
              data-testid="edge-name"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="edge-hardware" className="text-xs font-semibold text-muted-foreground">
                Hardware-ID
              </label>
              <Input
                id="edge-hardware"
                value={hardwareId}
                onChange={(e) => setHardwareId(e.target.value)}
                placeholder="MAC oder Serial"
                maxLength={128}
                data-testid="edge-hardware"
              />
            </div>
            <div>
              <label htmlFor="edge-ip" className="text-xs font-semibold text-muted-foreground">
                IP-Adresse
              </label>
              <Input
                id="edge-ip"
                value={ipAddress}
                onChange={(e) => setIpAddress(e.target.value)}
                placeholder="192.168.0.10"
                maxLength={64}
                data-testid="edge-ip"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="edge-mac" className="text-xs font-semibold text-muted-foreground">
                MAC-Adresse
              </label>
              <Input
                id="edge-mac"
                value={macAddress}
                onChange={(e) => setMacAddress(e.target.value)}
                placeholder="aa:bb:cc:dd:ee:ff"
                maxLength={32}
                data-testid="edge-mac"
              />
            </div>
            <div>
              <label htmlFor="edge-fw" className="text-xs font-semibold text-muted-foreground">
                Firmware-Version
              </label>
              <Input
                id="edge-fw"
                value={firmwareVersion}
                onChange={(e) => setFirmwareVersion(e.target.value)}
                placeholder="1.4.2"
                maxLength={32}
                data-testid="edge-fw"
              />
            </div>
          </div>

          <div>
            <label htmlFor="edge-address" className="text-xs font-semibold text-muted-foreground">
              Adresse
            </label>
            <Input
              id="edge-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Kanzleistraße 1, 78462 Konstanz"
              maxLength={255}
              data-testid="edge-address"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="edge-lat" className="text-xs font-semibold text-muted-foreground">
                Latitude
              </label>
              <Input
                id="edge-lat"
                type="number"
                step="0.0001"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="47.6597"
                data-testid="edge-lat"
              />
            </div>
            <div>
              <label htmlFor="edge-lng" className="text-xs font-semibold text-muted-foreground">
                Longitude
              </label>
              <Input
                id="edge-lng"
                type="number"
                step="0.0001"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="9.4755"
                data-testid="edge-lng"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="edge-storage" className="text-xs font-semibold text-muted-foreground">
                Storage (GB)
              </label>
              <Input
                id="edge-storage"
                type="number"
                min={1}
                value={storageGb}
                onChange={(e) => setStorageGb(e.target.value)}
                placeholder="500"
                data-testid="edge-storage"
              />
            </div>
            <div>
              <label htmlFor="edge-ram" className="text-xs font-semibold text-muted-foreground">
                RAM (MB)
              </label>
              <Input
                id="edge-ram"
                type="number"
                min={256}
                value={ramMb}
                onChange={(e) => setRamMb(e.target.value)}
                placeholder="8192"
                data-testid="edge-ram"
              />
            </div>
          </div>

          <div>
            <label htmlFor="edge-notes" className="text-xs font-semibold text-muted-foreground">
              Notizen
            </label>
            <textarea
              id="edge-notes"
              className="mt-1 flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              value={notes}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value)}
              rows={2}
              maxLength={2000}
              placeholder="z.B. Strom-Backup via USV, Inbetriebnahme-Datum…"
              data-testid="edge-notes"
            />
          </div>

          {error && (
            <p className="text-sm text-destructive" data-testid="edge-error">
              {error}
            </p>
          )}

          <div className="flex gap-2 pt-2">
            <Button type="submit" disabled={busy} data-testid="edge-submit">
              {busy ? 'Speichere…' : isEdit ? 'Edge-Node aktualisieren' : 'Edge-Node registrieren'}
            </Button>
            {onCancel && (
              <Button type="button" variant="ghost" onClick={onCancel}>
                Abbrechen
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
