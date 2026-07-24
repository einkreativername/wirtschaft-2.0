import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card.js';
import { Button } from '../ui/button.js';
import { Badge } from '../ui/badge.js';
import type { PendingVerification } from '../../lib/admin.js';

interface Props {
  item: PendingVerification;
  onReview: (input: { id: number; decision: 'approve' | 'reject'; notes?: string }) => void;
  busy?: boolean;
}

export function ProducerVerificationCard({ item, onReview, busy }: Props) {
  const [notes, setNotes] = useState('');

  return (
    <Card data-testid={`verification-card-${item.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              {item.name}
              <Badge variant="warning">Unverifiziert</Badge>
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {item.subcategory ?? item.type} · {item.city ?? '—'} {item.postalCode ?? ''}
            </p>
          </div>
          {item.profileImage || item.coverImage ? (
            <img
              src={item.profileImage || item.coverImage || ''}
              alt=""
              className="h-14 w-14 rounded-md object-cover border"
            />
          ) : (
            <span className="material-symbols-outlined text-4xl text-muted-foreground">storefront</span>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <dl className="grid grid-cols-2 gap-2">
          <div>
            <dt className="text-muted-foreground">Adresse</dt>
            <dd>{item.address || '—'}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Inhaber</dt>
            <dd>
              {item.ownerName || '—'}
              {item.ownerEmail && (
                <span className="block text-xs text-muted-foreground">{item.ownerEmail}</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Steuer-ID</dt>
            <dd>{item.taxId || '—'}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Handelsregister</dt>
            <dd>{item.businessRegistration || '—'}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Geo</dt>
            <dd>
              {item.latitude != null && item.longitude != null
                ? `${item.latitude.toFixed(4)}, ${item.longitude.toFixed(4)}`
                : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Produkte / Mitglieder</dt>
            <dd>
              {item.productCount} / {item.memberCount}
            </dd>
          </div>
        </dl>

        {item.description && (
          <p className="text-muted-foreground border-t pt-2">{item.description}</p>
        )}

        {/* Document preview placeholders — real file uploads come later */}
        <div className="border rounded-md p-3 bg-muted/30" data-testid="doc-preview">
          <p className="text-xs font-medium mb-1">Verifikations-Dokumente</p>
          <p className="text-xs text-muted-foreground">
            Steuer-ID: {item.taxId ? '✓ angegeben' : '✗ fehlt'} · Register:{' '}
            {item.businessRegistration ? '✓ angegeben' : '✗ fehlt'}
            {!item.taxId && !item.businessRegistration && ' — keine Dokumente hinterlegt'}
          </p>
        </div>

        <label className="block">
          <span className="text-xs text-muted-foreground">Admin-Notiz</span>
          <textarea
            className="mt-1 w-full min-h-[64px] rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional: Begründung für Approve/Reject"
            data-testid={`notes-${item.id}`}
          />
        </label>

        <div className="flex gap-2 pt-1">
          <Button
            className="flex-1"
            disabled={busy}
            onClick={() => onReview({ id: item.id, decision: 'approve', notes: notes || undefined })}
            data-testid={`approve-${item.id}`}
          >
            <span className="material-symbols-outlined text-base mr-1">check_circle</span>
            Approve
          </Button>
          <Button
            className="flex-1"
            variant="destructive"
            disabled={busy}
            onClick={() => onReview({ id: item.id, decision: 'reject', notes: notes || undefined })}
            data-testid={`reject-${item.id}`}
          >
            <span className="material-symbols-outlined text-base mr-1">cancel</span>
            Reject
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
