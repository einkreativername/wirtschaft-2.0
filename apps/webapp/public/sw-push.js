/* eslint-disable no-undef */
// Custom Service-Worker for Web-Push (Welle 4 Plan 05)
// Registered manually from main.tsx in production.

self.addEventListener('push', (event) => {
  if (!event.data) {
    console.warn('[SW] Push received without data');
    return;
  }

  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = { title: 'WIRtschaft', body: event.data.text() };
  }

  const {
    title = 'WIRtschaft',
    body,
    icon,
    badge,
    tag,
    data,
    actions,
    requireInteraction,
    vibrate,
  } = payload;

  const options = {
    body,
    icon: icon || '/icons/icon-192.png',
    badge: badge || '/icons/badge-72.png',
    tag: tag || 'wirtschaft-notification',
    data: data || {},
    actions: actions || [],
    requireInteraction: requireInteraction || false,
    vibrate: vibrate || [200, 100, 200],
    dir: 'auto',
    lang: 'de',
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const data = event.notification.data || {};
  const url = data.url || '/';
  const orderId = data.orderId;
  const messageId = data.messageId;
  const targetUrl = orderId
    ? `/orders/${orderId}`
    : messageId
      ? `/messages`
      : url;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          if (targetUrl && 'navigate' in client) {
            return client.navigate(targetUrl).then((c) => c && c.focus());
          }
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
      return undefined;
    }),
  );
});

self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const options = event.oldSubscription?.options;
        if (!options) return;
        const subscription = await self.registration.pushManager.subscribe(options);
        const json = subscription.toJSON();
        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            endpoint: subscription.endpoint,
            keys: json.keys,
            userAgent: self.navigator?.userAgent,
          }),
        });
      } catch (err) {
        console.error('[SW] pushsubscriptionchange failed', err);
      }
    })(),
  );
});
