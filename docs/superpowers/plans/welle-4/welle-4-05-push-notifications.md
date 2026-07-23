# Welle 4 Plan 05: Web-Push-Notifications (VAPID + Service Worker)

> **Status:** NEU (2026-07-23) | **Repo:** wirtschaft-webapp + wirtschaft-server | **Aufwand:** 1.5 Tage
> **Spec:** `docs/superpowers/specs/welle-4/README.md`
> **Muss-vor-Launch** (Top-5-Liste aus Spec-Pack-Audit)
> **Baut auf:** Welle 4 Plan 01 (PWA + vite-plugin-pwa) — Service-Worker-Setup ist da, fehlt nur Push-Handler

## Goal

Vollständige Web-Push-Notification-Pipeline: VAPID-Keys, Service-Worker-Push-Handler, User-Subscribe/Unsubscribe-UI, Backend-Endpoint zum Senden, 5 Notification-Typen (Order-Status, Pickup-Reminder, Producer-Message, Cart-Update, Beta-Launch).

## Architektur

```
packages/server/src/notifications/
├── pushService.ts                  # web-push-Library Wrapper
├── pushSubscriptions.ts            # DB-Tabelle + Service
└── sendPush.ts                     # Push-Notification-Sender
packages/server/src/db/schema/
└── pushSubscriptions.ts            # Drizzle-Schema
packages/server/src/routes/
└── push.ts                         # API-Routen
packages/webapp/public/
└── sw.js                           # Service Worker (generiert von vite-plugin-pwa, erweitert um Push-Handler)
packages/webapp/src/lib/
├── push.ts                         # Client-Subscribe-Logic
└── notificationPermission.ts       # Permission-Request
packages/webapp/src/components/notifications/
├── PushOptIn.tsx                   # Opt-In-Banner / -Toggle
└── NotificationTester.tsx          # Dev-Tool zum Testen
```

**Datenbank-Tabelle `push_subscriptions`:**
```typescript
// packages/server/src/db/schema/pushSubscriptions.ts
import { pgTable, uuid, varchar, timestamp, text, jsonb, index } from 'drizzle-orm/pg-core';
import { users } from './users';

export const pushSubscriptions = pgTable('push_subscriptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  endpoint: text('endpoint').notNull().unique(),
  p256dh: text('p256dh').notNull(), // Public Key
  auth: text('auth').notNull(),     // Auth Secret
  userAgent: text('user_agent'),
  language: varchar('language', { length: 8 }).notNull().default('de'),
  enabled: text('enabled').notNull().default('true'), // soft-disable
  lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userIdx: index('idx_push_subscriptions_user_id').on(table.userId),
  endpointIdx: index('idx_push_subscriptions_endpoint').on(table.endpoint),
}));
```

## Task 1: VAPID-Keys generieren + ENV-Vars

**Files:**
- Modify: `packages/server/src/lib/env.ts` (VAPID-Keys laden)
- Create: `scripts/setup/generate-vapid-keys.sh`

**VAPID-Keys (einmalig generieren):**
```bash
# Node.js One-Liner
npx web-push generate-vapid-keys

# Output:
# Public Key:  BLc4xRzKlKORKWlTVb3K4z9x9aXfWFwq3M2JzZ4d3T8K0S8G-tO8zPnQ5jLa7cBjKxZ_jf3L9j8U9W7h4i2k5Y0
# Private Key:  4Kv9Z8j0eX6sH5Yx2o9eR8cN3K7p4Q5tL1mB2nV6sXwE3R9yT8aS0dF1gU4hI6jM
```

**env.ts (Erweiterung):**
```typescript
export const env = {
  // ... existing
  VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY || '',
  VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY || '',
  VAPID_SUBJECT: process.env.VAPID_SUBJECT || 'mailto:hello@wirtschaft.de',
};
```

**generate-vapid-keys.sh:**
```bash
#!/usr/bin/env bash
set -euo pipefail

if [[ -f .env ]]; then
  if grep -q "VAPID_PUBLIC_KEY" .env; then
    echo "⚠️  VAPID-Keys bereits in .env"
    exit 0
  fi
fi

echo "Generiere VAPID-Keys..."
KEYS=$(npx web-push generate-vapid-keys --json 2>/dev/null || npx web-push generate-vapid-keys)

echo "" >> .env
echo "# VAPID-Keys für Web-Push (Welle 4 Plan 05)" >> .env
echo "VAPID_PUBLIC_KEY=${KEYS}" >> .env
echo "VAPID_PRIVATE_KEY=${KEYS}" >> .env
echo "VAPID_SUBJECT=mailto:hello@wirtschaft.de" >> .env

echo "✅ VAPID-Keys in .env geschrieben"
echo "⚠️  Diese Keys NIE in Git committen!"
```

**Wichtig:** VAPID-Keys sind wie Secrets zu behandeln (Private-Key darf nicht in Client-Bundle landen).

**Tests:**
- env.ts exportiert VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT
- generate-vapid-keys.sh erzeugt valide Keys (Public-Key = Base64-URL 88 Zeichen, Private-Key = 32 Bytes)

## Task 2: Push-Service (web-push Library Wrapper)

**Files:**
- Create: `packages/server/src/notifications/pushService.ts`

**pushService.ts (Skizze):**
```typescript
import webpush from 'web-push';
import { env } from '@/lib/env';
import { db } from '@/db';
import { pushSubscriptions } from '@/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { logger } from '@/lib/logger';

// VAPID-Config (einmalig beim Modul-Load)
webpush.setVapidDetails(
  env.VAPID_SUBJECT,
  env.VAPID_PUBLIC_KEY,
  env.VAPID_PRIVATE_KEY
);

interface PushPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: {
    url?: string;        // Click-URL
    orderId?: string;
    type?: string;
  };
  actions?: Array<{ action: string; title: string; icon?: string }>;
  requireInteraction?: boolean;
  silent?: boolean;
  vibrate?: number[];
}

interface SendResult {
  success: number;
  failed: number;
  errors: Array<{ subscriptionId: string; statusCode: number; message: string }>;
}

export async function sendPushToUser(userId: string, payload: PushPayload): Promise<SendResult> {
  const subscriptions = await db.select()
    .from(pushSubscriptions)
    .where(and(
      eq(pushSubscriptions.userId, userId),
      eq(pushSubscriptions.enabled, 'true'),
    ));

  if (subscriptions.length === 0) {
    logger.info({ userId }, 'Push: no subscriptions for user');
    return { success: 0, failed: 0, errors: [] };
  }

  const results = await Promise.allSettled(
    subscriptions.map((sub) =>
      webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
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
      // Update lastUsedAt
      await db.update(pushSubscriptions)
        .set({ lastUsedAt: new Date() })
        .where(eq(pushSubscriptions.id, sub.id));
    } else {
      sendResult.failed++;
      const err: any = result.reason;
      const statusCode = err?.statusCode || 0;

      sendResult.errors.push({
        subscriptionId: sub.id,
        statusCode,
        message: err?.message || 'Unknown error',
      });

      // 410 Gone oder 404 Not Found → Subscription ist tot, löschen
      if (statusCode === 410 || statusCode === 404) {
        logger.info({ subscriptionId: sub.id, userId }, 'Push: subscription expired, removing');
        await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id));
      }
    }
  }

  logger.info({ userId, ...sendResult }, 'Push: send result');
  return sendResult;
}

export async function sendPushToUsers(userIds: string[], payload: PushPayload): Promise<SendResult> {
  const results = await Promise.all(
    userIds.map((userId) => sendPushToUser(userId, payload))
  );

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

**Tests:**
- sendPushToUser: 1 Subscription → 1 success
- sendPushToUser: 0 Subscriptions → 0 success, 0 failed
- sendPushToUser: Subscription 410 Gone → wird gelöscht
- sendPushToUser: 1 von 3 fehlgeschlagen → failed=1, success=2
- VAPID-Config korrekt gesetzt
- payload mit allen Optionen (title, body, icon, badge, tag, data, actions)

## Task 3: API-Routen (Subscribe / Unsubscribe / Status)

**Files:**
- Create: `packages/server/src/routes/push.ts`
- Modify: `packages/server/src/server.ts` (Route registrieren)

**push.ts (Skizze):**
```typescript
import { Router, z } from '@/lib/api-helpers';
import { db } from '@/db';
import { pushSubscriptions } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth } from '@/auth/middleware';

export const pushRouter = Router();

const subscribeSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
  userAgent: z.string().optional(),
});

pushRouter.post('/api/push/subscribe', requireAuth, async (req, res) => {
  const userId = req.user.id;
  const body = subscribeSchema.parse(req.body);

  // Upsert (Endpoint ist unique)
  await db.insert(pushSubscriptions)
    .values({
      userId,
      endpoint: body.endpoint,
      p256dh: body.keys.p256dh,
      auth: body.keys.auth,
      userAgent: body.userAgent,
      language: req.user.language,
      enabled: 'true',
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

pushRouter.post('/api/push/unsubscribe', requireAuth, async (req, res) => {
  const userId = req.user.id;
  const { endpoint } = z.object({ endpoint: z.string().url() }).parse(req.body);

  await db.delete(pushSubscriptions)
    .where(and(
      eq(pushSubscriptions.userId, userId),
      eq(pushSubscriptions.endpoint, endpoint),
    ));

  res.json({ unsubscribed: true });
});

pushRouter.get('/api/push/status', requireAuth, async (req, res) => {
  const userId = req.user.id;
  const subscriptions = await db.select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId));

  res.json({
    count: subscriptions.length,
    enabled: subscriptions.some((s) => s.enabled === 'true'),
    devices: subscriptions.map((s) => ({
      id: s.id,
      userAgent: s.userAgent,
      enabled: s.enabled === 'true',
      createdAt: s.createdAt,
    })),
  });
});

pushRouter.patch('/api/push/toggle', requireAuth, async (req, res) => {
  const userId = req.user.id;
  const { enabled } = z.object({ enabled: z.boolean() }).parse(req.body);

  await db.update(pushSubscriptions)
    .set({ enabled: enabled ? 'true' : 'false' })
    .where(eq(pushSubscriptions.userId, userId));

  res.json({ enabled });
});
```

**Tests:**
- POST /subscribe: 201 + DB-Insert
- POST /subscribe mit existierender Endpoint: Upsert
- POST /unsubscribe: löscht Subscription
- GET /status: liefert User-Subscriptions
- PATCH /toggle: enabled = false → Subscription bleibt, sendPushToUser überspringt sie
- Auth-Required: ohne Auth → 401
- IDOR: User A kann nicht User B's Subscription löschen (filter by userId)

## Task 4: Service Worker Push-Handler

**Files:**
- Modify: `packages/webapp/vite.config.ts` (PWA-Workbox-Config)
- Create: `packages/webapp/src/sw/push-handler.ts` (Custom Service Worker)

**vite.config.ts (PWA-Workbox-Config):**
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'generateSW',
      workbox: {
        // Custom Push-Handler
        importScripts: ['/sw-push.js'],
      },
      manifest: {
        // ... existing
      },
    }),
  ],
});
```

**sw-push.js (Custom Service Worker Push-Handler):**
```javascript
// packages/webapp/public/sw-push.js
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
    data, // enthält { url, orderId, type }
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

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // Wenn schon ein Tab offen ist, fokussieren
      for (const client of windowClients) {
        if ('focus' in client) {
          if (orderId) {
            return client.navigate(`/orders/${orderId}`);
          }
          return client.focus();
        }
      }
      // Sonst neuen Tab öffnen
      return clients.openWindow(url);
    })
  );
});

self.addEventListener('pushsubscriptionchange', (event) => {
  // Subscription expired oder geändert → automatisch re-subscribe
  event.waitUntil(
    self.registration.pushManager.subscribe(event.oldSubscription?.options).then((subscription) => {
      // An Server senden
      return fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: subscription.endpoint,
          keys: subscription.toJSON().keys,
        }),
        credentials: 'include',
      });
    })
  );
});
```

**Tests:**
- Service Worker registriert sich
- Push-Event zeigt Notification mit korrekten Optionen
- Click-Event navigiert zur data.url
- Pushsubscriptionchange → automatischer Re-Subscribe
- Permission-Request funktioniert

## Task 5: Client-Subscribe-Logic + Permission-Flow

**Files:**
- Create: `packages/webapp/src/lib/push.ts`
- Create: `packages/webapp/src/lib/notificationPermission.ts`

**push.ts (Skizze):**
```typescript
import { urlBase64ToUint8Array } from '@/lib/base64';

export async function isPushSupported(): Promise<boolean> {
  return 'serviceWorker' in navigator && 'PushManager' in window;
}

export async function subscribeToPush(): Promise<PushSubscription | null> {
  if (!(await isPushSupported())) return null;

  const registration = await navigator.serviceWorker.ready;

  // Existierende Subscription holen oder neue erstellen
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

  // An Server senden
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

  // Server-Info
  await fetch('/api/push/unsubscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ endpoint: subscription.endpoint }),
  });

  // Browser-Info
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
  const result = await Notification.requestPermission();
  return result as PermissionState;
}
```

**Tests:**
- isPushSupported: in modernen Browsers → true
- subscribeToPush: holt Public-Key aus env, subscribed, sendet an Server
- unsubscribeFromPush: löscht Server- und Browser-Subscription
- Permission-Request Flow: default → granted/denied

## Task 6: Push-Opt-In-Component (UI)

**Files:**
- Create: `packages/webapp/src/components/notifications/PushOptIn.tsx`

**PushOptIn.tsx (Skizze — Bell-Icon + Opt-In-Dialog):**
```typescript
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Icon } from '@/components/icons/Icon';
import { useTranslation } from 'react-i18next';
import { subscribeToPush, unsubscribeFromPush } from '@/lib/push';
import { getNotificationPermission, requestNotificationPermission } from '@/lib/notificationPermission';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export function PushOptIn() {
  const { t } = useTranslation('notifications/opt-in');
  const [open, setOpen] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const queryClient = useQueryClient();

  const { data: status } = useQuery({
    queryKey: ['push-status'],
    queryFn: () => fetch('/api/push/status', { credentials: 'include' }).then((r) => r.json()),
  });

  useEffect(() => {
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

  if (permission === 'unsupported') return null;

  const isSubscribed = status?.enabled && permission === 'granted';

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label={t('openSettings')}
      >
        <Icon name={isSubscribed ? 'notifications' : 'notifications_off'} filled={isSubscribed} size={20} />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Icon name="notifications" size={24} />
              {t('title')}
            </DialogTitle>
            <DialogDescription>{t('description')}</DialogDescription>
          </DialogHeader>

          {isSubscribed ? (
            <div>
              <p className="text-sm text-on-surface/80 mb-4">
                {t('subscribed', { count: status.count })}
              </p>
              <ul className="text-sm space-y-1">
                {status.devices.map((device) => (
                  <li key={device.id} className="flex items-center gap-2">
                    <Icon name="devices" size={16} />
                    <span className="truncate">{device.userAgent}</span>
                  </li>
                ))}
              </ul>
              <Button variant="outline" onClick={handleOptOut} className="w-full mt-4">
                {t('unsubscribe')}
              </Button>
            </div>
          ) : (
            <div>
              <p className="text-sm text-on-surface/80 mb-4">{t('why')}</p>
              <ul className="text-sm space-y-2">
                <li className="flex items-start gap-2">
                  <Icon name="check" size={16} className="text-primary mt-0.5" />
                  <span>{t('benefit.orderUpdates')}</span>
                </li>
                <li className="flex items-start gap-2">
                  <Icon name="check" size={16} className="text-primary mt-0.5" />
                  <span>{t('benefit.pickupReminder')}</span>
                </li>
                <li className="flex items-start gap-2">
                  <Icon name="check" size={16} className="text-primary mt-0.5" />
                  <span>{t('benefit.producerMessages')}</span>
                </li>
              </ul>
            </div>
          )}

          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t('close')}
            </Button>
            {!isSubscribed && (
              <Button onClick={handleOptIn}>
                <Icon name="notifications" size={20} className="mr-2" />
                {t('enable')}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
```

**Tests:**
- Button rendert Bell-Icon
- Click öffnet Dialog
- Permission-Request funktioniert
- subscribeToPush wird bei 'granted' aufgerufen
- Unsubscribe-Flow funktioniert
- Status wird korrekt angezeigt (enabled/disabled, device count)

## Task 7: Notification-Trigger-Integration

**Files:**
- Modify: `packages/server/src/order/orderService.ts` (Order-Events → Push)
- Modify: `packages/server/src/workers/cartReminder.ts` (NEU)

**Order-Events → Push (5 Notification-Typen):**
```typescript
// In orderService.ts
import { sendPushToUser } from '@/notifications/pushService';

// 1. Order bestätigt (an Consumer)
async function markPaid(orderId: string) {
  const order = await db.select().from(orders).where(eq(orders.id, orderId));
  await sendPushToUser(order.consumerId, {
    title: 'Bestellung bestätigt',
    body: `Deine Bestellung #${orderId} wurde bezahlt.`,
    icon: '/icons/icon-192.png',
    data: { url: `/orders/${orderId}`, orderId, type: 'order.confirmed' },
    actions: [
      { action: 'view', title: 'Details ansehen' },
    ],
  });
}

// 2. Order-Status-Changed
async function changeState(orderId: string, newState: OrderState) {
  // ... existing code
  await sendPushToUser(order.consumerId, {
    title: 'Bestellung-Update',
    body: `Status: ${newState}`,
    data: { url: `/orders/${orderId}`, orderId, type: 'order.status_changed' },
  });
}

// 3. Pickup-Reminder (24h vor Slot)
async function sendPickupReminders() {
  // Worker: wirtschaft-pickup-reminder (cron hourly)
  // ... siehe Welle 3 Plan 02
  await sendPushToUser(order.consumerId, {
    title: 'Abholung morgen',
    body: `Hole deine Bestellung #${orderId} um ${slot.time} ab.`,
    icon: '/icons/pickup.png',
    data: { url: `/orders/${orderId}`, orderId, type: 'pickup.reminder' },
    requireInteraction: true,
  });
}

// 4. Producer bekommt neue Bestellung
async function notifyProducerNewOrder(producerId: string, orderId: string) {
  await sendPushToUser(producerId, {
    title: 'Neue Bestellung',
    body: `Bestellung #${orderId} eingegangen.`,
    data: { url: `/producer/orders/${orderId}`, orderId, type: 'producer.new_order' },
  });
}

// 5. Cart-Reminder (User hat Artikel im Cart, aber nicht bestellt nach 24h)
async function sendCartReminders() {
  // Worker: wirtschaft-cart-reminder (cron daily)
  // ... siehe Welle 3 Plan 02
  await sendPushToUser(userId, {
    title: 'Vergiss deinen Warenkorb nicht',
    body: `${count} Produkte warten auf dich.`,
    icon: '/icons/cart.png',
    data: { url: '/cart', type: 'cart.reminder' },
  });
}
```

**Cart-Reminder-Worker (NEU in Welle 3, aber Trigger-Logik hier):**
```typescript
// packages/server/src/workers/cartReminder.ts
import { Worker } from 'bullmq';
import { db } from '@/db';
import { carts, cartItems, products } from '@/db/schema';
import { sendPushToUser } from '@/notifications/pushService';
import { logger } from '@/lib/logger';

export const cartReminderWorker = new Worker(
  'cart-reminder',
  async (job) => {
    // User mit nicht-leeren Carts, die seit 24h nicht aktualisiert wurden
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
      try {
        await sendPushToUser(cart.userId, {
          title: 'Vergiss deinen Warenkorb nicht',
          body: `${cart.itemCount} Produkte warten auf dich.`,
          icon: '/icons/cart.png',
          data: { url: '/cart', type: 'cart.reminder' },
        });
      } catch (err: any) {
        logger.warn({ userId: cart.userId, error: err.message }, 'Cart reminder push failed');
      }
    }
  },
  { connection: redisConnection, concurrency: 1 }
);
```

**Tests:**
- Order paid → Push an Consumer mit korrektem Payload
- Order state changed → Push mit newState
- Pickup-Reminder → Push 24h vor Slot
- Producer new order → Push an Producer
- Cart-Reminder → nur bei stale carts (>24h)
- Failure-Handling: 410 Gone Subscription wird gelöscht

## Definition of Done

- [ ] VAPID-Keys generiert + in .env
- [ ] `push_subscriptions` DB-Tabelle + Migration
- [ ] Push-Service (web-push Library) mit VAPID-Config
- [ ] API-Routen: POST /subscribe, POST /unsubscribe, GET /status, PATCH /toggle
- [ ] Service Worker Push-Handler (push, notificationclick, pushsubscriptionchange)
- [ ] Client-Subscribe-Logic (subscribeToPush, unsubscribeFromPush)
- [ ] PushOptIn-Component (Bell-Icon, Dialog, Permission-Flow)
- [ ] 5 Notification-Trigger: Order-Confirmed, Order-Status, Pickup-Reminder, Producer-New-Order, Cart-Reminder
- [ ] Cart-Reminder-Worker (BullMQ, cron daily)
- [ ] Auto-cleanup: 410/404 Subscriptions werden gelöscht
- [ ] i18n (de + en) für alle UI-Texte
- [ ] Tests: ≥ 80% Coverage
- [ ] All Quality-Gates PASSED

## Notes

- VAPID-Keys sind asymmetric: Public darf in Client-Bundle, Private nur in Server
- 410 Gone / 404 Not Found = Subscription tot → löschen, sonst endlose Error-Logs
- Notification-Permission ist Browser-State, nicht Server-State → User muss aktiv zustimmen
- Cart-Reminder ist conversion-steigernd (Warenkorb-Abbrecher-Quote ~70%)
- pushsubscriptionchange-Handler ist critical für langlebige Subscriptions (Browser rotieren sie manchmal)
- Notification-Tag ermöglicht es, gleiche Notification zu ersetzen statt zu stapeln
