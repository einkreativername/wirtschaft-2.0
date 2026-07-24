# Welle 4 Plan 05: Web-Push-Notifications (VAPID + Service Worker)

> **Status:** ✅ DONE (2026-07-24) | **Repo:** wirtschaft-2.0/apps/server + apps/webapp | **Aufwand:** 1.5 Tage | **Priorität:** medium
> **Spec:** (zu erstellen in `docs/superpowers/specs/2026-07-24--push-notifications.md`)
> **Issue-Reference:** #4.5, #4.6, #4.7 in `backlog-addendum.md`
> **Plan-Refresh:** 2026-07-24 — komplett neu für Monorepo-Architektur. Basiert auf altem Plan-Stand, aber mit Korrekturen (kein `web-push`-Dependency-Name-Wechsel, Group-basierte Targeting).

## Goal

Vollständige Web-Push-Notification-Pipeline: VAPID-Keys, Service-Worker-Push-Handler, User-Subscribe/Unsubscribe-UI, Backend-Endpoint zum Senden, 5 Notification-Typen (Message-Received, Order-Status, Pickup-Reminder, Producer-Update, Beta-Launch). 410/404-Subscription-Auto-Cleanup.

## Architektur (Soll)

```
apps/server/src/
├── modules/notifications/
│   ├── pushService.ts                 # web-push-Library-Wrapper (VAPID-Config)
│   ├── pushSubscriptionService.ts     # DB-Service (CRUD + Auto-Cleanup)
│   ├── sendPush.ts                    # Public-API (an mehrere User)
│   └── __tests__/pushService.test.ts  # 6+ Tests
├── routes/
│   └── push.ts                        # /push/subscribe, /push/unsubscribe, /push/status, /push/toggle
└── lib/env.ts                         # VAPID_KEYS laden

apps/webapp/src/
├── lib/
│   ├── push.ts                        # subscribeToPush, unsubscribeFromPush, isPushSupported
│   └── notificationPermission.ts      # getNotificationPermission, requestNotificationPermission
├── components/notifications/
│   ├── PushOptIn.tsx                  # Bell-Icon + Dialog + Permission-Flow
│   └── __tests__/PushOptIn.test.tsx
└── public/
    └── sw-push.js                     # Custom Service-Worker (push, notificationclick, pushsubscriptionchange)

scripts/setup/
└── generate-vapid-keys.mjs            # One-Time VAPID-Key-Generator
```

**Datenbank-Tabelle (Migration 0009_push_subscriptions.sql):**
```sql
CREATE TABLE wirtschaft2.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES wirtschaft2.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT,
  language VARCHAR(8) NOT NULL DEFAULT 'de',
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_push_subscriptions_user_id ON wirtschaft2.push_subscriptions(user_id);
CREATE INDEX idx_push_subscriptions_endpoint ON wirtschaft2.push_subscriptions(endpoint);
```

## Task 1: VAPID-Keys generieren + ENV-Vars (TDD: 2 Tests)

**Files:**
- Create: `apps/server/src/lib/env.ts` (Erweiterung um VAPID-Felder)
- Create: `scripts/setup/generate-vapid-keys.mjs`
- Modify: `.env.development` (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT)
- Modify: `apps/webapp/.env.development` (VITE_VAPID_PUBLIC_KEY)

**env.ts (Erweiterung):**
```typescript
export const env = {
  // ... existing
  VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY || '',
  VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY || '',
  VAPID_SUBJECT: process.env.VAPID_SUBJECT || 'mailto:hello@wirtschaft.local',
};
```

**VITE_VAPID_PUBLIC_KEY (apps/webapp/.env.development):**
```
VITE_VAPID_PUBLIC_KEY=BLc4xRzKlKORKWlTVb3K4z9x9aXfWFwq3M2JzZ4d3T8K0S8G-tO8zPnQ5jLa7cBjKxZ_jf3L9j8U9W7h4i2k5Y0
```

**generate-vapid-keys.mjs:**
```javascript
#!/usr/bin/env node
import webpush from 'web-push';
import fs from 'node:fs';
import path from 'node:path';

const keys = webpush.generateVAPIDKeys();
const envFile = path.resolve(process.cwd(), '.env.development');

let envContent = fs.readFileSync(envFile, 'utf-8');
if (envContent.includes('VAPID_PUBLIC_KEY=')) {
  console.log('⚠️  VAPID-Keys bereits in .env.development');
  process.exit(0);
}

envContent += `\n# VAPID-Keys für Web-Push (Welle 4 Plan 05)\n`;
envContent += `VAPID_PUBLIC_KEY=${keys.publicKey}\n`;
envContent += `VAPID_PRIVATE_KEY=${keys.privateKey}\n`;
envContent += `VAPID_SUBJECT=mailto:hello@wirtschaft.local\n`;

fs.writeFileSync(envFile, envContent);
console.log('✅ VAPID-Keys in .env.development geschrieben');
console.log('⚠️  Diese Keys NIE in Git committen!');
```

**TDD Tests (`env.test.ts`):**
```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

describe('VAPID env', () => {
  const originalEnv = { ...process.env };
  beforeEach(() => { process.env = { ...originalEnv }; });
  afterEach(() => { process.env = originalEnv; });

  it('exports VAPID_PUBLIC_KEY from env', async () => {
    process.env.VAPID_PUBLIC_KEY = 'test-public-key';
    const { env } = await import('../../lib/env.js');
    expect(env.VAPID_PUBLIC_KEY).toBe('test-public-key');
  });

  it('falls back to empty string when VAPID keys missing', async () => {
    delete process.env.VAPID_PUBLIC_KEY;
    const { env } = await import('../../lib/env.js');
    expect(env.VAPID_PUBLIC_KEY).toBe('');
  });
});
```

## Task 2: Push-Service (web-push Library Wrapper) (TDD: 6 Tests)

**Files:**
- Create: `apps/server/src/modules/notifications/pushService.ts`
- Create: `apps/server/src/modules/notifications/__tests__/pushService.test.ts`
- Modify: `apps/server/package.json` (web-push@^3.6.7 + @types/web-push)

**pushService.ts (Soll):**
```typescript
import webpush from 'web-push';
import { env } from '@/lib/env';
import { db } from '@/db';
import { pushSubscriptions } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { logger } from '@/lib/logger';

// VAPID-Config (einmalig beim Modul-Load)
webpush.setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);

export interface PushPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: {
    url?: string;
    orderId?: string;
    messageId?: string;
    type?: string;
  };
  actions?: Array<{ action: string; title: string; icon?: string }>;
  requireInteraction?: boolean;
  silent?: boolean;
  vibrate?: number[];
}

export interface SendResult {
  success: number;
  failed: number;
  errors: Array<{ subscriptionId: string; statusCode: number; message: string }>;
}

export async function sendPushToUser(userId: string, payload: PushPayload): Promise<SendResult> {
  const subscriptions = await db.select()
    .from(pushSubscriptions)
    .where(and(
      eq(pushSubscriptions.userId, userId),
      eq(pushSubscriptions.enabled, true),
    ));

  if (subscriptions.length === 0) {
    logger.info({ userId }, 'Push: no subscriptions for user');
    return { success: 0, failed: 0, errors: [] };
  }

  const results = await Promise.allSettled(
    subscriptions.map((sub) =>
      webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify(payload),
        { TTL: 86400 } // 24h
      )
    )
  );

  const sendResult: SendResult = { success: 0, failed: 0, errors: [] };

  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    const sub = subscriptions[i];

    if (result.status === 'fulfilled') {
      sendResult.success++;
      await db.update(pushSubscriptions)
        .set({ lastUsedAt: new Date() })
        .where(eq(pushSubscriptions.id, sub.id));
    } else {
      sendResult.failed++;
      const err: any = result.reason;
      const statusCode = err?.statusCode || 0;

      sendResult.errors.push({ subscriptionId: sub.id, statusCode, message: err?.message || 'Unknown error' });

      // 410 Gone / 404 Not Found → Subscription ist tot, löschen
      if (statusCode === 410 || statusCode === 404) {
        logger.info({ subscriptionId: sub.id, userId }, 'Push: subscription expired, removing');
        await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id));
      }
    }
  }

  logger.info({ userId, success: sendResult.success, failed: sendResult.failed }, 'Push: send result');
  return sendResult;
}

export async function sendPushToUsers(userIds: string[], payload: PushPayload): Promise<SendResult> {
  const results = await Promise.all(userIds.map((userId) => sendPushToUser(userId, payload)));
  return results.reduce(
    (acc, r) => ({
      success: acc.success + r.success,
      failed: acc.failed + r.failed,
      errors: [...acc.errors, ...r.errors],
    }),
    { success: 0, failed: 0, errors: [] }
  );
}
```

**TDD Tests:**
- `sendPushToUser`: 1 Subscription → 1 success
- `sendPushToUser`: 0 Subscriptions → 0 success, 0 failed
- `sendPushToUser`: Subscription 410 Gone → wird gelöscht
- `sendPushToUser`: 1 von 3 fehlgeschlagen → failed=1, success=2
- `sendPushToUser`: Subscription mit `enabled=false` → wird übersprungen
- `sendPushToUsers`: aggregiert Success/Failed korrekt
- VAPID-Config korrekt gesetzt (modul-load side-effect)

## Task 3: API-Routen (TDD: 5 Tests)

**Files:**
- Create: `apps/server/src/routes/push.ts`
- Modify: `apps/server/src/app.ts` (mount /push + zod-helpers)

**push.ts (Soll):**
```typescript
import { Router } from 'express';
import { z } from 'zod';
import { db } from '@/db';
import { pushSubscriptions } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth } from '@/middleware/auth';

export const pushRouter = Router();

const subscribeSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
  userAgent: z.string().optional(),
});

pushRouter.post('/push/subscribe', requireAuth, async (req, res) => {
  const userId = req.user.id;
  const body = subscribeSchema.parse(req.body);

  // Upsert by endpoint (unique)
  await db.insert(pushSubscriptions)
    .values({
      userId,
      endpoint: body.endpoint,
      p256dh: body.keys.p256dh,
      auth: body.keys.auth,
      userAgent: body.userAgent,
      language: req.user.language || 'de',
      enabled: true,
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        userId,
        p256dh: body.keys.p256dh,
        auth: body.keys.auth,
        lastUsedAt: new Date(),
      },
    });

  res.status(201).json({ subscribed: true });
});

pushRouter.post('/push/unsubscribe', requireAuth, async (req, res) => {
  const userId = req.user.id;
  const { endpoint } = z.object({ endpoint: z.string().url() }).parse(req.body);

  await db.delete(pushSubscriptions)
    .where(and(
      eq(pushSubscriptions.userId, userId),
      eq(pushSubscriptions.endpoint, endpoint),
    ));

  res.json({ unsubscribed: true });
});

pushRouter.get('/push/status', requireAuth, async (req, res) => {
  const userId = req.user.id;
  const subscriptions = await db.select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId));

  res.json({
    count: subscriptions.length,
    enabled: subscriptions.some((s) => s.enabled),
    devices: subscriptions.map((s) => ({
      id: s.id,
      userAgent: s.userAgent,
      enabled: s.enabled,
      createdAt: s.createdAt,
    })),
  });
});

pushRouter.patch('/push/toggle', requireAuth, async (req, res) => {
  const userId = req.user.id;
  const { enabled } = z.object({ enabled: z.boolean() }).parse(req.body);

  await db.update(pushSubscriptions)
    .set({ enabled })
    .where(eq(pushSubscriptions.userId, userId));

  res.json({ enabled });
});
```

**IDOR-Sicherheit:** Alle Routen filtern by `userId` aus JWT. User A kann nicht User B's Subscription löschen/abfragen (404 statt 403 für Tests).

**TDD Tests:**
- POST /push/subscribe: 201 + DB-Insert
- POST /push/subscribe mit existierender Endpoint: Upsert (kein Duplicate)
- POST /push/unsubscribe: löscht eigene Subscription
- POST /push/unsubscribe mit fremder Endpoint: 0 rows affected, 200 (oder 404, je nach Design)
- GET /push/status: liefert eigene Subscriptions
- PATCH /push/toggle: enabled = false → Subscription bleibt, sendPushToUser überspringt sie
- Auth-Required: ohne Auth → 401
- IDOR: User A's GET /push/status zeigt nicht User B's Subscriptions

## Task 4: Service Worker Push-Handler (TDD: 3 Tests)

**Files:**
- Create: `apps/webapp/public/sw-push.js`

**sw-push.js (Soll):**
```javascript
// Custom Service-Worker für Web-Push (Vite injiziert NICHT — manuell in main.tsx registriert)
self.addEventListener('push', (event) => {
  if (!event.data) {
    console.warn('[SW] Push received without data');
    return;
  }

  const payload = event.data.json();
  const { title, body, icon, badge, tag, data, actions, requireInteraction, vibrate } = payload;

  const options = {
    body,
    icon: icon || '/icons/icon-192.png',
    badge: badge || '/icons/badge-72.png',
    tag: tag || 'wirtschaft-notification',
    data,
    actions: actions || [],
    requireInteraction: requireInteraction || false,
    vibrate: vibrate || [200, 100, 200],
    dir: 'auto',
    lang: 'de',
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const url = event.notification.data?.url || '/';
  const orderId = event.notification.data?.orderId;
  const messageId = event.notification.data?.messageId;
  const targetUrl = orderId ? `/orders/${orderId}` : messageId ? `/messages/${messageId}` : url;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          if (targetUrl) return client.navigate(targetUrl);
          return client.focus();
        }
      }
      return clients.openWindow(targetUrl);
    })
  );
});

self.addEventListener('pushsubscriptionchange', (event) => {
  // Subscription expired oder geändert → automatisch re-subscribe
  event.waitUntil(
    self.registration.pushManager.subscribe(event.oldSubscription?.options).then((subscription) => {
      return fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: subscription.endpoint,
          keys: subscription.toJSON().keys,
          userAgent: navigator.userAgent,
        }),
        credentials: 'include',
      });
    })
  );
});
```

**Registration in `apps/webapp/src/main.tsx` (Erweiterung):**
```typescript
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw-push.js')
      .then((reg) => console.log('[SW] registered', reg))
      .catch((err) => console.error('[SW] registration failed', err));
  });
}
```

**TDD Tests (mit vitest + jsdom):**
- `sw-push.js` ist eine valide JS-Datei (lint + parse)
- `notificationclick` mit `data.url` → öffnet diese URL
- `notificationclick` mit `data.orderId` → navigiert zu `/orders/:id`
- `pushsubscriptionchange` → re-subscribed und sendet an /api/push/subscribe

## Task 5: Client-Subscribe-Logic (TDD: 4 Tests)

**Files:**
- Create: `apps/webapp/src/lib/push.ts`
- Create: `apps/webapp/src/lib/notificationPermission.ts`
- Create: `apps/webapp/src/lib/__tests__/push.test.ts`

**push.ts (Soll):**
```typescript
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return new Uint8Array([...rawData].map((c) => c.charCodeAt(0)));
}

export async function isPushSupported(): Promise<boolean> {
  return 'serviceWorker' in navigator && 'PushManager' in window;
}

export async function subscribeToPush(): Promise<PushSubscription | null> {
  if (!(await isPushSupported())) return null;

  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    const publicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;
    if (!publicKey) {
      console.error('VITE_VAPID_PUBLIC_KEY not set');
      return null;
    }
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }

  await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      endpoint: subscription.endpoint,
      keys: subscription.toJSON().keys,
      userAgent: navigator.userAgent,
    }),
  });

  return subscription;
}

export async function unsubscribeFromPush(): Promise<boolean> {
  if (!(await isPushSupported())) return false;
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return true;

  await fetch('/api/push/unsubscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ endpoint: subscription.endpoint }),
  });

  await subscription.unsubscribe();
  return true;
}
```

**notificationPermission.ts:**
```typescript
export type PermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export async function getNotificationPermission(): Promise<PermissionState> {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission as PermissionState;
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  if (!('Notification' in window)) return 'unsupported';
  return (await Notification.requestPermission()) as PermissionState;
}
```

**TDD Tests:**
- `isPushSupported`: in modernen Browsers → true
- `subscribeToPush`: holt Public-Key aus env, subscribed, sendet an Server (mit fetch-Mock)
- `unsubscribeFromPush`: löscht Server- und Browser-Subscription
- `getNotificationPermission`: 'default' | 'granted' | 'denied' | 'unsupported'
- `requestNotificationPermission`: returns Promise<PermissionState>

## Task 6: Push-Opt-In-Component (TDD: 3 Tests)

**Files:**
- Create: `apps/webapp/src/components/notifications/PushOptIn.tsx`
- Create: `apps/webapp/src/components/notifications/__tests__/PushOptIn.test.tsx`
- Modify: `apps/webapp/src/components/layout/Header.tsx` (mount PushOptIn)

**PushOptIn.tsx (Soll):**
```typescript
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Icon } from '@/components/icons';
import { useTranslation } from 'react-i18next';
import { subscribeToPush, unsubscribeFromPush, isPushSupported } from '@/lib/push';
import { getNotificationPermission, requestNotificationPermission, type PermissionState } from '@/lib/notificationPermission';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export function PushOptIn() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [permission, setPermission] = useState<PermissionState>('default');
  const [supported, setSupported] = useState(true);
  const queryClient = useQueryClient();

  const { data: status } = useQuery({
    queryKey: ['push-status'],
    queryFn: () => fetch('/api/push/status', { credentials: 'include' }).then((r) => r.json()),
  });

  useEffect(() => {
    isPushSupported().then(setSupported);
    getNotificationPermission().then(setPermission);
  }, []);

  const handleOptIn = async () => {
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === 'granted') {
      await subscribeToPush();
      queryClient.invalidateQueries({ queryKey: ['push-status'] });
    }
    setOpen(false);
  };

  const handleOptOut = async () => {
    await unsubscribeFromPush();
    queryClient.invalidateQueries({ queryKey: ['push-status'] });
  };

  if (!supported) return null;

  const isSubscribed = status?.enabled && permission === 'granted';

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label={t('notifications.openSettings')}
      >
        <Icon name={isSubscribed ? 'notifications' : 'notifications_off'} filled={isSubscribed} size={20} />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Icon name="notifications" size={24} />
              {t('notifications.title')}
            </DialogTitle>
            <DialogDescription>{t('notifications.description')}</DialogDescription>
          </DialogHeader>

          {isSubscribed ? (
            <div>
              <p className="text-sm text-muted-foreground mb-4">
                {t('notifications.subscribed', { count: status.count })}
              </p>
              <ul className="text-sm space-y-1">
                {status.devices.map((device: any) => (
                  <li key={device.id} className="flex items-center gap-2">
                    <Icon name="devices" size={16} />
                    <span className="truncate">{device.userAgent}</span>
                  </li>
                ))}
              </ul>
              <Button variant="outline" onClick={handleOptOut} className="w-full mt-4">
                {t('notifications.unsubscribe')}
              </Button>
            </div>
          ) : (
            <div>
              <p className="text-sm text-muted-foreground mb-4">{t('notifications.why')}</p>
              <ul className="text-sm space-y-2">
                <li className="flex items-start gap-2">
                  <Icon name="check" size={16} className="text-primary mt-0.5" />
                  <span>{t('notifications.benefit.orderUpdates')}</span>
                </li>
                <li className="flex items-start gap-2">
                  <Icon name="check" size={16} className="text-primary mt-0.5" />
                  <span>{t('notifications.benefit.pickupReminder')}</span>
                </li>
                <li className="flex items-start gap-2">
                  <Icon name="check" size={16} className="text-primary mt-0.5" />
                  <span>{t('notifications.benefit.producerMessages')}</span>
                </li>
              </ul>
            </div>
          )}

          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t('notifications.close')}
            </Button>
            {!isSubscribed && (
              <Button onClick={handleOptIn}>
                <Icon name="notifications" size={20} className="mr-2" />
                {t('notifications.enable')}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
```

**i18n-Keys (Erweiterung in de/common.json + en/common.json):**
```json
"notifications": {
  "openSettings": "Benachrichtigungs-Einstellungen",
  "title": "Push-Benachrichtigungen",
  "description": "Erhalte Updates zu deinen Bestellungen, Abholungen und Nachrichten.",
  "subscribed": "Du hast {{count}} Gerät(e) registriert",
  "unsubscribe": "Abmelden",
  "why": "Push-Benachrichtigungen helfen dir:",
  "close": "Schließen",
  "enable": "Aktivieren",
  "benefit": {
    "orderUpdates": "Order-Status-Updates",
    "pickupReminder": "Abholungs-Erinnerungen",
    "producerMessages": "Neue Nachrichten von Erzeugern"
  }
}
```

**TDD Tests (vitest + jsdom):**
- Button rendert Bell-Icon
- Click öffnet Dialog
- Permission-Request funktioniert (mock `Notification.requestPermission`)
- subscribeToPush wird bei 'granted' aufgerufen
- Unsubscribe-Flow funktioniert
- Status wird korrekt angezeigt (enabled/disabled, device count)

## Task 7: Notification-Trigger-Integration (5 Notification-Typen)

**Files:**
- Modify: `apps/server/src/modules/messages/messageService.ts` (sendMessage → Push an Empfänger)
- Modify: `apps/server/src/modules/orders/orderService.ts` (Order-Events → Push)
- Modify: `apps/server/src/workers/cartReminder.ts` (NEU, BullMQ cron daily)

**5 Notification-Typen:**

### 1. Message-Received (DM)
```typescript
// In messageService.sendMessage, nach DB-Insert:
import { sendPushToUser } from '@/modules/notifications/pushService';

if (thread.userAId !== senderId) {
  await sendPushToUser(thread.userAId, {
    title: `Neue Nachricht von ${sender.displayName}`,
    body: message.body.slice(0, 100),
    icon: '/icons/icon-192.png',
    data: { url: `/messages/${message.id}`, messageId: message.id, type: 'message.received' },
  });
} else {
  await sendPushToUser(thread.userBId, { /* analog */ });
}
```

### 2. Order-Status-Changed (Welle 5)
```typescript
// In orderService.changeState, nach DB-Update:
await sendPushToUser(order.consumerId, {
  title: 'Bestellung-Update',
  body: `Status: ${newState}`,
  data: { url: `/orders/${order.id}`, orderId: order.id, type: 'order.status_changed' },
});
```

### 3. Pickup-Reminder (24h vor Slot)
```typescript
// In workers/pickupReminder.ts (BullMQ, cron hourly):
const upcomingOrders = await db.select()
  .from(orders)
  .where(and(
    eq(orders.status, 'READY'),
    sql`${orders.pickupAt} BETWEEN NOW() AND NOW() + INTERVAL '24 hours'`,
  ));

for (const order of upcomingOrders) {
  await sendPushToUser(order.consumerId, {
    title: 'Abholung morgen',
    body: `Hole deine Bestellung #${order.id.slice(-8)} ab.`,
    data: { url: `/orders/${order.id}`, orderId: order.id, type: 'pickup.reminder' },
    requireInteraction: true,
  });
}
```

### 4. Producer-Update (neues Produkt, neues Angebot)
```typescript
// In productService.create / offerService.create, nach DB-Insert:
const followers = await getGroupFollowers(groupId);
await sendPushToUsers(followers, {
  title: `${group.name} hat etwas Neues`,
  body: `${product.name} — ${price} € / ${unit}`,
  data: { url: `/products/${product.id}`, type: 'group.new_product' },
});
```

### 5. Cart-Reminder (User hat Artikel >24h nicht bestellt)
```typescript
// In workers/cartReminder.ts (BullMQ, cron daily):
const staleCarts = await db.select({
  userId: carts.userId,
  itemCount: sql<number>`COUNT(${cartItems.id})`,
})
.from(carts)
.leftJoin(cartItems, eq(cartItems.cartId, carts.id))
.where(and(
  sql`${carts.updatedAt} < NOW() - INTERVAL '24 hours'`,
  sql`${carts.convertedToOrderId} IS NULL`,
))
.groupBy(carts.userId);

for (const cart of staleCarts) {
  await sendPushToUser(cart.userId, {
    title: 'Vergiss deinen Warenkorb nicht',
    body: `${cart.itemCount} Produkte warten auf dich.`,
    data: { url: '/cart', type: 'cart.reminder' },
  });
}
```

## Definition of Done

- [ ] VAPID-Keys generiert + in .env (server + webapp)
- [ ] Migration 0009_push_subscriptions.sql ausgeführt
- [ ] `pushService.ts` mit VAPID-Config + sendPushToUser/sendPushToUsers
- [ ] API-Routen: POST /push/subscribe, POST /push/unsubscribe, GET /push/status, PATCH /push/toggle
- [ ] Service Worker (`/sw-push.js`) mit push, notificationclick, pushsubscriptionchange
- [ ] Client-Subscribe-Logic (`push.ts`)
- [ ] `PushOptIn.tsx` (Bell-Icon + Dialog + Permission-Flow)
- [ ] 5 Notification-Trigger integriert (DM, Order, Pickup, Producer-Update, Cart-Reminder)
- [ ] Auto-Cleanup: 410/404 Subscriptions werden in pushService gelöscht
- [ ] i18n-Keys für `notifications.*` (de + en)
- [ ] Tests: ≥ 80% Coverage (pushService, routes, push.ts, PushOptIn)
- [ ] All Quality-Gates: typecheck + lint + test + build PASSED
- [ ] Manual E2E-Test: Subscribe in Chrome → Trigger Push → Notification sichtbar → Click → öffnet /messages/:id oder /orders/:id

## Backlog-Reference

`docs/superpowers/issues/backlog-addendum.md`:
- #4.5 Push-Notification Subscription-Model (VAPID) — **TODO**
- #4.6 Web-Push-Handler + 5 Notification-Typen — **TODO**
- #4.7 pushsubscriptionchange-Handler + 410/404-Auto-Cleanup — **TODO**

## Out-of-Scope (für spätere Wellen)

- Push-Bulletins (Admin broadcast an alle User) — Welle 6
- Push-Analytics (Delivery-Rate, Click-Through-Rate) — Welle 6
- iOS-Push (über Apple-Push-Notification-Service statt WebPush) — erst 2027
