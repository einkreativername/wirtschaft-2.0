import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { Card, CardContent } from '../../components/ui/card.js';
import { Badge } from '../../components/ui/badge.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import {
  useAdminMedia,
  useUploadMedia,
  useDeleteMedia,
  fileToBase64,
  type MediaAsset,
} from '../../lib/admin.js';
import { useAuth } from '../../lib/auth-context.js';
import { ApiError } from '../../lib/api.js';

const API_BASE = (import.meta.env['VITE_API_BASE'] as string | undefined) ?? 'http://localhost:3001';

export function MediaLibraryPage() {
  const { api } = useAuth();
  const [bucket, setBucket] = useState('');
  const [detail, setDetail] = useState<MediaAsset | null>(null);
  const { data, isLoading } = useAdminMedia({
    bucket: bucket.trim() || undefined,
    limit: 60,
  });
  const upload = useUploadMedia();
  const del = useDeleteMedia();

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataBase64 = await fileToBase64(file);
      await upload.mutateAsync({
        filename: file.name,
        dataBase64,
        bucket: bucket.trim() || 'default',
      });
      toast.success(`${file.name} hochgeladen`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Upload fehlgeschlagen');
    } finally {
      e.target.value = '';
    }
  }

  function mediaUrl(m: MediaAsset) {
    // relative URL from API — prefix with API_BASE for <img>
    return `${API_BASE}${m.url}`;
  }

  // Attach token via fetch blob for authenticated images is heavy;
  // for admin preview we open detail and use fetch with Authorization.
  const [previewUrls, setPreviewUrls] = useState<Record<number, string>>({});

  async function ensurePreview(m: MediaAsset) {
    if (previewUrls[m.id]) return;
    try {
      // api.request expects JSON — use raw fetch with token from localStorage
      const token = localStorage.getItem('wirtschaft-access-token');
      const res = await fetch(mediaUrl(m), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include',
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setPreviewUrls((prev) => ({ ...prev, [m.id]: url }));
    } catch {
      /* ignore */
    }
  }

  const media = data?.media ?? [];

  return (
    <div className="container mx-auto px-4 py-8" data-testid="media-library">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <Link to="/admin" className="hover:text-foreground">
              Admin
            </Link>
            <span>/</span>
            <span>Media</span>
          </div>
          <h1 className="text-3xl font-bold">Media-Library</h1>
          <p className="text-sm text-muted-foreground mt-1">{data?.total ?? 0} Dateien</p>
        </div>
        <Button asChild variant="outline">
          <Link to="/admin">← Dashboard</Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-3 mb-6 items-end">
        <div>
          <label className="text-xs text-muted-foreground" htmlFor="bucket">
            Bucket-Filter
          </label>
          <Input
            id="bucket"
            placeholder="default"
            value={bucket}
            onChange={(e) => setBucket(e.target.value)}
            className="w-40"
            data-testid="media-bucket"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground block mb-1">Upload (jpg/png/webp)</label>
          <Input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => void onFile(e)}
            disabled={upload.isPending}
            data-testid="media-upload"
            className="max-w-xs"
          />
        </div>
        {/* silence unused api lint */}
        <span className="sr-only">{api ? '' : ''}</span>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4" data-testid="media-grid">
          {media.map((m) => {
            void ensurePreview(m);
            return (
              <Card
                key={m.id}
                className="overflow-hidden cursor-pointer hover:ring-2 hover:ring-ring"
                data-testid={`media-card-${m.id}`}
                onClick={() => setDetail(m)}
              >
                <div className="aspect-square bg-muted flex items-center justify-center">
                  {previewUrls[m.id] ? (
                    <img
                      src={previewUrls[m.id]}
                      alt={m.originalName ?? m.filename}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="material-symbols-outlined text-4xl text-muted-foreground">
                      image
                    </span>
                  )}
                </div>
                <CardContent className="p-3 space-y-1">
                  <p className="text-xs font-medium truncate">{m.originalName ?? m.filename}</p>
                  <div className="flex gap-1 flex-wrap">
                    <Badge variant="outline" className="text-[10px]">
                      {m.bucket}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      {(m.sizeBytes / 1024).toFixed(1)} KB
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {media.length === 0 && (
            <p className="col-span-full text-center text-muted-foreground py-12">
              Noch keine Medien. Lade ein Bild hoch.
            </p>
          )}
        </div>
      )}

      {detail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          data-testid="media-detail"
          onClick={() => setDetail(null)}
        >
          <Card className="max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <CardContent className="pt-6 space-y-3 text-sm">
              <h2 className="text-lg font-semibold">{detail.originalName ?? detail.filename}</h2>
              <dl className="grid grid-cols-2 gap-2">
                <div>
                  <dt className="text-muted-foreground">ID</dt>
                  <dd>{detail.id}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">MIME</dt>
                  <dd>{detail.mime}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Bucket</dt>
                  <dd>{detail.bucket}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Größe</dt>
                  <dd>{(detail.sizeBytes / 1024).toFixed(1)} KB</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Erstellt</dt>
                  <dd>{new Date(detail.createdAt).toLocaleString('de-DE')}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-muted-foreground">URL</dt>
                  <dd className="break-all text-xs">{detail.url}</dd>
                </div>
              </dl>
              <div className="flex gap-2 pt-2">
                <Button variant="outline" className="flex-1" onClick={() => setDetail(null)}>
                  Schließen
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  disabled={del.isPending}
                  data-testid="media-delete"
                  onClick={() => {
                    if (!window.confirm('Medium soft-deleten?')) return;
                    del.mutate(detail.id, {
                      onSuccess: () => {
                        toast.success('Gelöscht');
                        setDetail(null);
                      },
                      onError: () => toast.error('Löschen fehlgeschlagen'),
                    });
                  }}
                >
                  Löschen
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
