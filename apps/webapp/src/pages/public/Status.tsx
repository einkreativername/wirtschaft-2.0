import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card.js';
import { Badge } from '../../components/ui/badge.js';
import { Skeleton } from '../../components/ui/skeleton.js';

const API_BASE = (import.meta.env['VITE_API_BASE'] as string | undefined) ?? 'http://localhost:3001';

interface StatusPayload {
  status: string;
  service: string;
  version?: string;
  uptime?: number;
  checks?: { postgres: string; redis: string };
}

export function StatusPage() {
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['public-status'],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/public/status`);
      const body = (await res.json()) as StatusPayload;
      return { ok: res.ok, body };
    },
    refetchInterval: 30_000,
  });

  const ready = data?.ok && data.body.checks?.postgres === 'up' && data.body.checks?.redis === 'up';

  return (
    <div className="container mx-auto px-4 py-12 max-w-2xl" data-testid="page-status">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl font-bold">System-Status</h1>
        <button
          type="button"
          className="text-sm text-primary underline"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          Aktualisieren
        </button>
      </div>

      {isLoading ? (
        <Skeleton className="h-40" />
      ) : isError ? (
        <p className="text-destructive">Status konnte nicht geladen werden.</p>
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Gesamt</CardTitle>
              <Badge variant={ready ? 'success' : 'warning'} data-testid="status-badge">
                {ready ? 'Operational' : 'Degraded'}
              </Badge>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-1">
              <p>Service: {data?.body.service}</p>
              <p>Version: {data?.body.version ?? '—'}</p>
              <p>Uptime: {data?.body.uptime != null ? `${data.body.uptime}s` : '—'}</p>
            </CardContent>
          </Card>
          <div className="grid sm:grid-cols-2 gap-4">
            <CheckCard name="Postgres" status={data?.body.checks?.postgres} />
            <CheckCard name="Redis" status={data?.body.checks?.redis} />
          </div>
        </div>
      )}
    </div>
  );
}

function CheckCard({ name, status }: { name: string; status?: string }) {
  const up = status === 'up';
  return (
    <Card data-testid={`check-${name.toLowerCase()}`}>
      <CardContent className="pt-6 flex items-center justify-between">
        <span className="font-medium">{name}</span>
        <Badge variant={up ? 'success' : 'secondary'}>{status ?? 'unknown'}</Badge>
      </CardContent>
    </Card>
  );
}
