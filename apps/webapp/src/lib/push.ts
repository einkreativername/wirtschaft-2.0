/**
 * Client Web-Push helpers (Welle 4 Plan 05)
 */
import type { ApiClient } from './api.js';
import { requestNotificationPermission, getNotificationPermission } from './notificationPermission.js';

function urlBase64ToUint8Array(base64String: string): BufferSource {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const output = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    output[i] = rawData.charCodeAt(i);
  }
  return output;
}

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

/** Leer lassen blendet Push im UI aus. Kein Subscribe-Versuch, kein Fehler. */
export function isVapidPublicKeyConfigured(): boolean {
  const key = import.meta.env['VITE_VAPID_PUBLIC_KEY'];
  return typeof key === 'string' && key.trim().length > 0;
}

export async function registerPushServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.register('/sw-push.js');
  } catch (err) {
    console.error('[push] SW registration failed', err);
    return null;
  }
}

export async function subscribeToPush(api: ApiClient): Promise<PushSubscription | null> {
  if (!isPushSupported() || !isVapidPublicKeyConfigured()) return null;

  const permission = await requestNotificationPermission();
  if (permission !== 'granted') return null;

  // Ensure SW is registered
  let registration = await navigator.serviceWorker.getRegistration();
  if (!registration) {
    registration = (await registerPushServiceWorker()) ?? undefined;
  }
  if (!registration) return null;

  await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    const publicKey = import.meta.env['VITE_VAPID_PUBLIC_KEY'] as string | undefined;
    if (!publicKey || publicKey.trim().length === 0) return null;
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }

  const json = subscription.toJSON();
  await api.request('/push/subscribe', {
    method: 'POST',
    body: JSON.stringify({
      endpoint: subscription.endpoint,
      keys: json.keys,
      userAgent: navigator.userAgent,
    }),
  });

  return subscription;
}

export async function unsubscribeFromPush(api: ApiClient): Promise<boolean> {
  if (!isPushSupported()) return false;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return true;

  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return true;

  try {
    await api.request('/push/unsubscribe', {
      method: 'POST',
      body: JSON.stringify({ endpoint: subscription.endpoint }),
    });
  } catch {
    // Still try local unsubscribe
  }

  await subscription.unsubscribe();
  return true;
}

export async function getPushStatus(api: ApiClient): Promise<{
  count: number;
  enabled: boolean;
  devices: Array<{ id: number; userAgent: string | null; enabled: boolean; createdAt: string }>;
}> {
  return api.request('/push/status');
}

export async function togglePushEnabled(api: ApiClient, enabled: boolean): Promise<{ enabled: boolean }> {
  return api.request('/push/toggle', {
    method: 'PATCH',
    body: JSON.stringify({ enabled }),
  });
}

export { getNotificationPermission };
