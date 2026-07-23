# Welle 2 Plan 11: DSGVO Daten-Export (Art. 15) + Account-Löschung (Art. 17)

> **Status:** NEU (2026-07-23) | **Repo:** wirtschaft-server + wirtschaft-webapp | **Aufwand:** 1.5 Tage
> **Spec:** `docs/superpowers/specs/welle-2/README.md`
> **Muss-vor-Launch** (Top-5-Liste aus Spec-Pack-Audit)
> **DSGVO:** Art. 15 (Recht auf Datenübertragbarkeit) + Art. 17 (Recht auf Löschung) + Art. 20 (Recht auf Datenübertragbarkeit)

## Goal

User kann jederzeit (a) alle seine Daten als JSON+PDF-Export herunterladen und (b) Account unwiderruflich löschen mit Cascade aller personenbezogenen Daten. Async-Worker für Heavy-Lifting, Audit-Log für Compliance-Nachweis.

## Architektur

```
packages/server/src/user/
├── dsgvoService.ts                 # Export-Logik (alle User-Daten aggregieren)
├── dsgvoDeleteService.ts           # Hard-Delete mit Cascade
├── dataExport.ts                   # JSON + HTML-zu-PDF (Playwright/Puppeteer)
└── auditLog.ts                     # Compliance-Audit-Log
packages/server/src/db/schema/
├── dsgvoRequests.ts                # data_export_requests + account_deletion_requests
└── auditLog.ts
packages/server/src/workers/
├── dsgvoExport.ts                  # BullMQ-Worker für Export-Generation
└── dsgvoDelete.ts                  # BullMQ-Worker für Account-Löschung
packages/webapp/src/pages/settings/
├── DataExport.tsx                  # UI: "Daten exportieren" Button + Status
└── DeleteAccount.tsx               # UI: "Account löschen" mit Bestätigungs-Flow
```

**Datenbank-Tabellen:**
```typescript
// packages/server/src/db/schema/dsgvoRequests.ts
import { pgTable, uuid, varchar, timestamp, jsonb, integer, text, boolean } from 'drizzle-orm/pg-core';

export const dataExportRequests = pgTable('data_export_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  status: varchar('status', { length: 32 }).notNull().default('pending'), // pending, processing, ready, expired, failed
  requestedAt: timestamp('requested_at', { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  expiresAt: timestamp('expires_at', { withTimezone: true }), // 30 Tage nach completed
  downloadUrl: text('download_url'), // S3-URL (signed, expires)
  fileSizeBytes: integer('file_size_bytes'),
  failureReason: text('failure_reason'),
});

export const accountDeletionRequests = pgTable('account_deletion_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  status: varchar('status', { length: 32 }).notNull().default('pending'), // pending, confirmed, processing, completed, failed
  requestedAt: timestamp('requested_at', { withTimezone: true }).notNull().defaultNow(),
  confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  scheduledFor: timestamp('scheduled_for', { withTimezone: true }).notNull(), // 7-Tage-Grace-Period
  reason: text('reason'), // optional
  failureReason: text('failure_reason'),
});

export const auditLog = pgTable('audit_log', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id'), // nullable für System-Actions
  action: varchar('action', { length: 64 }).notNull(), // 'dsgvo.export.requested', 'dsgvo.delete.requested', 'dsgvo.delete.completed', ...
  resourceType: varchar('resource_type', { length: 64 }),
  resourceId: varchar('resource_id', { length: 255 }),
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: text('user_agent'),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
```

## Task 1: DSGVO-Service (Export-Logik)

**Files:**
- Create: `packages/server/src/user/dsgvoService.ts`

**dsgvoService.ts (Skizze):**
```typescript
import { db } from '@/db';
import { users, producerProfiles, consumerProfiles, orders, orderItems, betaSignups, newsletterSubscribers, inAppNotifications, pushSubscriptions } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function aggregateUserData(userId: string): Promise<{
  profile: any;
  producerProfile?: any;
  consumerProfile?: any;
  orders: any[];
  orderItems: any[];
  betaSignups: any[];
  newsletterSubscriptions: any[];
  inAppNotifications: any[];
  pushSubscriptions: any[];
  exportedAt: string;
}> {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) throw new Error('User not found');

  const [producer] = await db.select().from(producerProfiles).where(eq(producerProfiles.userId, userId));
  const [consumer] = await db.select().from(consumerProfiles).where(eq(consumerProfiles.userId, userId));

  const userOrders = await db.select().from(orders).where(eq(orders.consumerId, userId));
  // ... weitere Queries

  return {
    profile: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      language: user.language,
      createdAt: user.createdAt,
      // KEINE Passwörter, Tokens, etc.
    },
    producerProfile: producer ?? undefined,
    consumerProfile: consumer ?? undefined,
    orders: userOrders,
    // ...
    exportedAt: new Date().toISOString(),
  };
}
```

**Wichtig:** Export enthält NIE:
- Password-Hashes
- JWT-Secrets
- Refresh-Tokens
- Verschlüsselte Crypto-Keys
- Andere User-Daten (nur eigene)

**Tests:**
- aggregateUserData mit User mit allen Profilen → vollständige Aggregation
- aggregateUserData mit Producer-only → producerProfile da, consumerProfile undefined
- aggregateUserData mit Consumer-only → consumerProfile da, producerProfile undefined
- Password/Token-Felder NICHT im Export (sicherheitsrelevant!)
- exportedAt ISO-Format

## Task 2: Export-Generation (JSON + HTML-PDF)

**Files:**
- Create: `packages/server/src/user/dataExport.ts`

**dataExport.ts (Skizze):**
```typescript
import { aggregateUserData } from './dsgvoService';
import { uploadToS3 } from '@/lib/s3';
import { marked } from 'marked';
import puppeteer from 'puppeteer';

export async function generateDataExport(userId: string): Promise<{
  jsonBuffer: Buffer;
  pdfBuffer: Buffer;
  totalSize: number;
}> {
  const data = await aggregateUserData(userId);

  // 1. JSON-Export
  const jsonString = JSON.stringify(data, null, 2);
  const jsonBuffer = Buffer.from(jsonString, 'utf-8');

  // 2. PDF-Export (HTML generiert → Puppeteer)
  const html = generateHtmlFromData(data);
  const browser = await puppeteer.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '20mm', right: '20mm', bottom: '20mm', left: '20mm' },
    });
    return { jsonBuffer, pdfBuffer, totalSize: jsonBuffer.length + pdfBuffer.length };
  } finally {
    await browser.close();
  }
}

function generateHtmlFromData(data: any): string {
  return `
    <html>
      <head>
        <meta charset="utf-8">
        <title>WIRtschaft Daten-Export</title>
        <style>
          body { font-family: Inter, system-ui, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; }
          h1 { color: #347356; }
          h2 { margin-top: 32px; border-bottom: 1px solid #ccc; padding-bottom: 4px; }
          table { width: 100%; border-collapse: collapse; margin: 16px 0; }
          th, td { text-align: left; padding: 8px; border-bottom: 1px solid #eee; }
          th { background: #f5f5f5; }
        </style>
      </head>
      <body>
        <h1>WIRtschaft Daten-Export</h1>
        <p>Export erstellt am: ${new Date(data.exportedAt).toLocaleString('de-DE')}</p>

        <h2>Profil</h2>
        <table>
          <tr><th>ID</th><td>${data.profile.id}</td></tr>
          <tr><th>E-Mail</th><td>${data.profile.email}</td></tr>
          <tr><th>Name</th><td>${data.profile.firstName} ${data.profile.lastName}</td></tr>
          <tr><th>Rolle</th><td>${data.profile.role}</td></tr>
        </table>

        <h2>Bestellungen (${data.orders.length})</h2>
        <table>
          <thead><tr><th>ID</th><th>Datum</th><th>Status</th><th>Total</th></tr></thead>
          <tbody>
            ${data.orders.map((o) => `
              <tr>
                <td>${o.id}</td>
                <td>${new Date(o.createdAt).toLocaleDateString('de-DE')}</td>
                <td>${o.status}</td>
                <td>${o.total} €</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <p style="margin-top: 40px; font-size: 12px; color: #666;">
          Maschinenlesbarer JSON-Export separat verfügbar. Bei Fragen: datenschutz@wirtschaft.de
        </p>
      </body>
    </html>
  `;
}

export async function uploadExportToS3(userId: string, requestId: string, jsonBuffer: Buffer, pdfBuffer: Buffer): Promise<{
  jsonUrl: string;
  pdfUrl: string;
}> {
  const timestamp = Date.now();
  const jsonKey = `dsgvo-exports/${userId}/${requestId}-${timestamp}.json`;
  const pdfKey = `dsgvo-exports/${userId}/${requestId}-${timestamp}.pdf`;

  const jsonUrl = await uploadToS3(jsonKey, jsonBuffer, 'application/json', 86400 * 7); // 7 Tage gültig
  const pdfUrl = await uploadToS3(pdfKey, pdfBuffer, 'application/pdf', 86400 * 7);

  return { jsonUrl, pdfUrl };
}
```

**Tests:**
- generateDataExport erzeugt JSON+PDF-Buffer
- JSON enthält alle aggregierten Daten
- PDF ist valides PDF (magic bytes %PDF-)
- S3-Upload mit signed URL (7-Tage-Expiration)
- File-Size korrekt berechnet

## Task 3: Export-Worker + API-Route

**Files:**
- Create: `packages/server/src/workers/dsgvoExport.ts`
- Create: `packages/server/src/routes/dsgvo.ts` (API-Routen)

**dsgvoExport.ts (Skizze):**
```typescript
import { Worker } from 'bullmq';
import { db } from '@/db';
import { dataExportRequests, auditLog } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { generateDataExport, uploadExportToS3 } from '@/user/dataExport';
import { sendTemplatedEmail } from '@/notifications/emailTemplates';
import { logger } from '@/lib/logger';

export const dsgvoExportWorker = new Worker(
  'dsgvo-export',
  async (job) => {
    const { requestId, userId } = job.data;
    logger.info({ requestId, userId }, 'DSGVO export: starting');

    try {
      await db.update(dataExportRequests)
        .set({ status: 'processing' })
        .where(eq(dataExportRequests.id, requestId));

      const { jsonBuffer, pdfBuffer, totalSize } = await generateDataExport(userId);
      const { jsonUrl, pdfUrl } = await uploadExportToS3(userId, requestId, jsonBuffer, pdfBuffer);

      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 Tage

      await db.update(dataExportRequests)
        .set({
          status: 'ready',
          downloadUrl: pdfUrl, // Primary: PDF
          fileSizeBytes: totalSize,
          completedAt: new Date(),
          expiresAt,
        })
        .where(eq(dataExportRequests.id, requestId));

      // User per Email informieren
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (user) {
        await sendTemplatedEmail('DsgvoExportReady', {
          name: user.firstName,
          downloadUrl: pdfUrl,
          jsonUrl,
          expiresIn: '30 Tage',
        }, { email: user.email, language: user.language as 'de' | 'en' });
      }

      // Audit-Log
      await db.insert(auditLog).values({
        userId,
        action: 'dsgvo.export.completed',
        resourceType: 'data_export_request',
        resourceId: requestId,
      });

      logger.info({ requestId, userId, totalSize }, 'DSGVO export: completed');
    } catch (err: any) {
      logger.error({ requestId, userId, error: err.message }, 'DSGVO export: failed');
      await db.update(dataExportRequests)
        .set({ status: 'failed', failureReason: err.message })
        .where(eq(dataExportRequests.id, requestId));
      throw err;
    }
  },
  { connection: redisConnection, concurrency: 2 }
);
```

**API-Route `POST /api/me/export` (User-Triggered):**
```typescript
import { Router } from 'express';
import { z } from 'zod';
import { db } from '@/db';
import { dataExportRequests, auditLog } from '@/db/schema';
import { queueDsgvoExport } from '@/workers/dsgvoExport';
import { requireAuth } from '@/auth/middleware';
import { logger } from '@/lib/logger';

export const dsgvoRouter = Router();

dsgvoRouter.post('/api/me/export', requireAuth, async (req, res) => {
  const userId = req.user.id;

  // Rate-Limit: max 1 Export pro 24h
  const recent = await db.select()
    .from(dataExportRequests)
    .where(and(
      eq(dataExportRequests.userId, userId),
      gt(dataExportRequests.requestedAt, sql`NOW() - INTERVAL '24 hours'`),
    ));
  if (recent.length > 0) {
    return res.status(429).json({ error: 'Export bereits angefordert, max 1x pro 24h' });
  }

  // Request anlegen
  const [request] = await db.insert(dataExportRequests).values({
    userId,
    status: 'pending',
  }).returning();

  // Audit-Log
  await db.insert(auditLog).values({
    userId,
    action: 'dsgvo.export.requested',
    resourceType: 'data_export_request',
    resourceId: request.id,
    ipAddress: req.ip,
    userAgent: req.get('User-Agent'),
  });

  // Worker triggern
  await queueDsgvoExport({ requestId: request.id, userId });

  res.status(202).json({
    requestId: request.id,
    status: 'pending',
    message: 'Export wird vorbereitet. Du erhältst eine E-Mail mit Download-Link.',
  });
});

dsgvoRouter.get('/api/me/export/:requestId', requireAuth, async (req, res) => {
  const userId = req.user.id;
  const { requestId } = req.params;

  const [request] = await db.select()
    .from(dataExportRequests)
    .where(and(
      eq(dataExportRequests.id, requestId),
      eq(dataExportRequests.userId, userId),
    ));

  if (!request) return res.status(404).json({ error: 'Export-Request nicht gefunden' });

  res.json({
    status: request.status,
    downloadUrl: request.status === 'ready' ? request.downloadUrl : null,
    expiresAt: request.expiresAt,
    completedAt: request.completedAt,
  });
});
```

**Tests:**
- POST /api/me/export: 202 + Request-ID, Worker wird getriggert
- Rate-Limit: 2. Request innerhalb 24h → 429
- Auth-Required: ohne Auth → 401
- Audit-Log-Eintrag wird erstellt
- GET /api/me/export/:id: nur eigene Requests sichtbar (IDOR-Test)
- Worker komplettiert Export, Status = 'ready', Email wird versendet

## Task 4: Account-Löschung mit 7-Tage-Grace-Period

**Files:**
- Create: `packages/server/src/user/dsgvoDeleteService.ts`
- Create: `packages/server/src/workers/dsgvoDelete.ts`

**dsgvoDeleteService.ts (Skizze):**
```typescript
import { db } from '@/db';
import { users, orders, producerProfiles, consumerProfiles, refreshTokens, pushSubscriptions, inAppNotifications, auditLog } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function requestAccountDeletion(userId: string, reason?: string): Promise<{ scheduledFor: Date }> {
  const scheduledFor = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 Tage Grace

  await db.insert(accountDeletionRequests).values({
    userId,
    status: 'pending',
    scheduledFor,
    reason,
  });

  // Bestätigungs-Email mit Cancel-Link
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (user) {
    await sendTemplatedEmail('AccountDeletionRequested', {
      name: user.firstName,
      scheduledFor: scheduledFor.toLocaleDateString('de-DE'),
      cancelUrl: `${env.APP_URL}/settings/delete-account?token=${generateCancelToken(userId)}`,
    }, { email: user.email, language: user.language as 'de' | 'en' });
  }

  return { scheduledFor };
}

export async function cancelAccountDeletion(userId: string): Promise<void> {
  await db.update(accountDeletionRequests)
    .set({ status: 'cancelled' })
    .where(and(
      eq(accountDeletionRequests.userId, userId),
      eq(accountDeletionRequests.status, 'pending'),
    ));
}

export async function executeAccountDeletion(userId: string): Promise<void> {
  // Hard-Delete mit Cascade
  await db.transaction(async (tx) => {
    // 1. Producer-spezifische Daten
    await tx.delete(producerProducts).where(eq(producerProducts.producerId, userId));
    await tx.delete(producerProfiles).where(eq(producerProfiles.userId, userId));

    // 2. Consumer-spezifische Daten
    await tx.delete(orders).where(eq(orders.consumerId, userId));
    await tx.delete(consumerProfiles).where(eq(consumerProfiles.userId, userId));

    // 3. Auth-Daten
    await tx.delete(refreshTokens).where(eq(refreshTokens.userId, userId));
    await tx.delete(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));

    // 4. Notifications
    await tx.delete(inAppNotifications).where(eq(inAppNotifications.userId, userId));

    // 5. User selbst
    await tx.delete(users).where(eq(users.id, userId));

    // 6. Audit-Log (BEHALTEN für Compliance, aber User-ID auf null)
    await tx.insert(auditLog).values({
      userId: null,
      action: 'dsgvo.delete.completed',
      metadata: { deletedUserId: userId, deletedAt: new Date().toISOString() },
    });
  });
}
```

**Worker (Cron alle 24h, prüft scheduledFor ≤ NOW()):**
```typescript
export const dsgvoDeleteWorker = new Worker(
  'dsgvo-delete',
  async (job) => {
    const dueRequests = await db.select()
      .from(accountDeletionRequests)
      .where(and(
        eq(accountDeletionRequests.status, 'pending'),
        lte(accountDeletionRequests.scheduledFor, new Date()),
      ));

    for (const req of dueRequests) {
      try {
        await executeAccountDeletion(req.userId);
        await db.update(accountDeletionRequests)
          .set({ status: 'completed', completedAt: new Date() })
          .where(eq(accountDeletionRequests.id, req.id));
        logger.info({ userId: req.userId }, 'DSGVO delete: completed');
      } catch (err: any) {
        logger.error({ userId: req.userId, error: err.message }, 'DSGVO delete: failed');
        await db.update(accountDeletionRequests)
          .set({ status: 'failed', failureReason: err.message })
          .where(eq(accountDeletionRequests.id, req.id));
      }
    }
  },
  { connection: redisConnection, concurrency: 1 }
);
```

**Tests:**
- requestAccountDeletion legt Request an mit scheduledFor = NOW + 7d
- Cancel-Email mit gültigem Token
- cancelAccountDeletion setzt status = 'cancelled'
- executeAccountDeletion löscht alle User-Daten in Transaction
- Audit-Log bleibt erhalten (für Compliance)
- 7-Tage-Grace-Period: scheduledFor noch nicht erreicht → kein Delete
- scheduledFor erreicht → Delete wird ausgeführt

## Task 5: Webapp-UI für Daten-Export + Account-Löschung

**Files:**
- Create: `packages/webapp/src/pages/settings/DataExport.tsx`
- Create: `packages/webapp/src/pages/settings/DeleteAccount.tsx`
- Modify: `packages/webapp/src/pages/settings/Index.tsx` (Settings-Navigation)

**DataExport.tsx (Skizze):**
```typescript
import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/icons/Icon';
import { useTranslation } from 'react-i18next';

export function DataExport() {
  const { t } = useTranslation('settings/data-export');
  const [lastRequest, setLastRequest] = useState<string | null>(null);

  const { data: existing } = useQuery({
    queryKey: ['data-export', 'latest'],
    queryFn: () => fetch('/api/me/export/latest').then((r) => r.json()),
  });

  const requestExport = useMutation({
    mutationFn: () => fetch('/api/me/export', { method: 'POST' }).then((r) => r.json()),
    onSuccess: (data) => {
      setLastRequest(data.requestId);
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon name="download" size={24} />
          {t('title')}
        </CardTitle>
        <CardDescription>{t('description')}</CardDescription>
      </CardHeader>
      <CardContent>
        {existing?.status === 'ready' && existing.downloadUrl && (
          <div className="mb-4 p-4 bg-primary-container rounded-lg">
            <p className="text-sm">{t('ready')}</p>
            <Button asChild className="mt-2">
              <a href={existing.downloadUrl} download>
                <Icon name="download" size={20} className="mr-2" />
                {t('download')}
              </a>
            </Button>
            <p className="text-xs text-on-surface/60 mt-2">
              {t('expires', { date: new Date(existing.expiresAt).toLocaleDateString('de-DE') })}
            </p>
          </div>
        )}

        <Button
          onClick={() => requestExport.mutate()}
          disabled={requestExport.isPending || existing?.status === 'pending'}
        >
          {requestExport.isPending ? (
            <Icon name="progress_activity" size={20} className="animate-spin mr-2" />
          ) : (
            <Icon name="download" size={20} className="mr-2" />
          )}
          {t('requestNew')}
        </Button>

        {lastRequest && (
          <p className="text-sm text-on-surface/70 mt-4">
            <Icon name="check" size={16} className="text-primary inline mr-1" />
            {t('requestSubmitted')}
          </p>
        )}

        <p className="text-xs text-on-surface/50 mt-4">
          {t('rateLimit')}
        </p>
      </CardContent>
    </Card>
  );
}
```

**DeleteAccount.tsx (Skizze mit 2-Step-Bestätigung):**
```typescript
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/icons/Icon';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export function DeleteAccount() {
  const { t } = useTranslation('settings/delete-account');
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [reason, setReason] = useState('');

  const requestDelete = useMutation({
    mutationFn: () => fetch('/api/me/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    }).then((r) => r.json()),
    onSuccess: (data) => {
      setConfirmOpen(false);
      navigate('/account-deletion-pending', { state: { scheduledFor: data.scheduledFor } });
    },
  });

  return (
    <Card className="border-2 border-error">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-error">
          <Icon name="warning" size={24} />
          {t('title')}
        </CardTitle>
        <CardDescription>{t('description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="list-disc pl-6 space-y-1 text-sm text-on-surface/80 mb-4">
          <li>{t('consequences.profileDeleted')}</li>
          <li>{t('consequences.ordersArchived')}</li>
          <li>{t('consequences.noRestore')}</li>
          <li>{t('consequences.gracePeriod')}</li>
        </ul>
        <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
          {t('cta')}
        </Button>
      </CardContent>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('confirm.title')}</DialogTitle>
            <DialogDescription>{t('confirm.description')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm">{t('confirm.typeToConfirm', { word: 'LÖSCHEN' })}</p>
            <Input
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value.toUpperCase())}
              placeholder="LÖSCHEN"
            />
            <textarea
              className="w-full p-2 border rounded"
              placeholder={t('confirm.reasonPlaceholder')}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              {t('confirm.cancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={() => requestDelete.mutate()}
              disabled={confirmation !== 'LÖSCHEN' || requestDelete.isPending}
            >
              {requestDelete.isPending ? (
                <Icon name="progress_activity" size={20} className="animate-spin mr-2" />
              ) : null}
              {t('confirm.delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
```

**Tests:**
- DataExport: Request-Button disabled wenn pending, Download-Link wenn ready
- DeleteAccount: Confirm-Button disabled bis "LÖSCHEN" eingetippt
- Cancel-Link per Email funktioniert
- Pending-Page zeigt scheduledFor-Datum
- Audit-Log-Eintrag bei beiden Aktionen

## Definition of Done

- [ ] `data_export_requests` + `account_deletion_requests` + `audit_log` DB-Tabellen
- [ ] Aggregate-User-Data-Logik: Profile + Orders + Notifications + Subscriptions
- [ ] JSON + HTML-PDF Export mit Puppeteer
- [ ] S3-Upload mit 7-Tage signed URL
- [ ] Export-Worker (BullMQ) triggert auf POST /api/me/export
- [ ] Rate-Limit: max 1 Export pro 24h
- [ ] Account-Deletion mit 7-Tage-Grace-Period
- [ ] Cancel-Email mit Token-Link
- [ ] Hard-Delete mit Transaction + Cascade
- [ ] Audit-Log bleibt (für Compliance-Nachweis)
- [ ] Settings-UI: DataExport + DeleteAccount Pages
- [ ] i18n (de + en) für alle UI-Texte + E-Mails
- [ ] Tests: ≥ 80% Coverage
- [ ] All Quality-Gates PASSED

## Notes

- DSGVO Art. 15 + 17 sind **Pflicht-Rechte** — kein User darf daran gehindert werden
- 7-Tage-Grace-Period ist Standard: User kann sich "abmelden" und binnen 7 Tagen zurückkehren (Cancel-Link)
- Audit-Log ist Compliance-Beweis: bei Aufsichtsbehörden-Beschwerde zeigen können "wir haben gelöscht"
- Hard-Delete (nicht Soft-Delete) ist korrekt für DSGVO — Tombstone mit `deletedAt` wäre personenbezogenes Datum
- Audit-Log behält User-ID nicht (null), nur den Fakt der Löschung
- S3-URLs mit 7-Tage-Expiration (länger als 30-Tage-Aufbewahrung, weil User Zeit zum Download braucht)
