import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../lib/auth-context.js';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { ShareButtons } from '../../components/ui/ShareButtons.js';

export function GroupDetail() {
  const { id } = useParams<{ id: string }>();
  const { api } = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ['group', id],
    queryFn: () => api.request<{ group: { id: number; name: string; type: string; subcategory: string | null; description: string | null; city: string | null; isVerified: boolean } }>(`/groups/${id}`),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="container py-12 space-y-4">
        <Skeleton className="h-12 w-1/2" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container py-12">
        <Card className="border-destructive">
          <CardContent className="pt-6 text-destructive">Group nicht gefunden.</CardContent>
        </Card>
      </div>
    );
  }

  const g = data.group;
  return (
    <div className="container py-12 max-w-3xl">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CardTitle>{g.name}</CardTitle>
            {g.isVerified && <span className="material-symbols-outlined text-primary">verified</span>}
          </div>
          <p className="text-sm text-muted-foreground">
            {g.type} {g.subcategory ? `· ${g.subcategory}` : ''} {g.city ? `· ${g.city}` : ''}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {g.description && <p className="text-muted-foreground">{g.description}</p>}
          <ShareButtons
            url={typeof window !== 'undefined' ? `${window.location.origin}/groups/${g.id}` : `/groups/${g.id}`}
            title={g.name}
            text={`Schau dir ${g.name} auf wirtschaft an`}
            className="pt-2 border-t"
            size="sm"
          />
        </CardContent>
      </Card>
    </div>
  );
}
