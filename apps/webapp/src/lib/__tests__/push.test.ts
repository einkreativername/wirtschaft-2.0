import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  isPushSupported,
  isVapidPublicKeyConfigured,
  subscribeToPush,
  unsubscribeFromPush,
} from '../push.js';
import {
  getNotificationPermission,
  requestNotificationPermission,
} from '../notificationPermission.js';
import type { ApiClient } from '../api.js';

describe('notificationPermission', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns unsupported when Notification missing', () => {
    vi.stubGlobal('Notification', undefined);
    expect(getNotificationPermission()).toBe('unsupported');
  });

  it('returns current Notification.permission', () => {
    vi.stubGlobal('Notification', {
      permission: 'granted',
      requestPermission: vi.fn(),
    });
    expect(getNotificationPermission()).toBe('granted');
  });

  it('requestNotificationPermission delegates to Notification.requestPermission', async () => {
    const spy = vi.fn().mockResolvedValue('granted');
    vi.stubGlobal('Notification', {
      permission: 'default',
      requestPermission: spy,
    });
    await expect(requestNotificationPermission()).resolves.toBe('granted');
    expect(spy).toHaveBeenCalled();
  });
});

describe('isPushSupported', () => {
  it('is boolean in jsdom (serviceWorker may be absent)', () => {
    expect(typeof isPushSupported()).toBe('boolean');
  });
});

describe('isVapidPublicKeyConfigured', () => {
  it('is false when VITE_VAPID_PUBLIC_KEY is unset', () => {
    expect(isVapidPublicKeyConfigured()).toBe(false);
  });
});

describe('subscribeToPush / unsubscribeFromPush', () => {
  const api = {
    request: vi.fn().mockResolvedValue({ subscribed: true }),
  } as unknown as ApiClient;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('subscribeToPush returns null without console noise when the VAPID key is missing', async () => {
    vi.stubGlobal('PushManager', class PushManager {});
    vi.stubGlobal('Notification', {
      permission: 'default',
      requestPermission: vi.fn().mockResolvedValue('granted'),
    });
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { register: vi.fn(), getRegistration: vi.fn(), ready: Promise.resolve({}) },
    });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const result = await subscribeToPush(api);
    expect(result).toBeNull();
    expect(errorSpy).not.toHaveBeenCalled();
    expect(api.request).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('subscribeToPush returns null when push unsupported', async () => {
    const result = await subscribeToPush(api);
    if (!isPushSupported()) {
      expect(result).toBeNull();
    }
  });

  it('unsubscribeFromPush returns boolean gracefully without SW', async () => {
    const result = await unsubscribeFromPush(api);
    expect(typeof result).toBe('boolean');
  });
});
