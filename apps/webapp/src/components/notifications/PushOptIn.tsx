/**
 * PushOptIn — Bell button to enable/disable Web-Push (Welle 4 Plan 05)
 */
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../lib/auth-context.js';
import {
  getNotificationPermission,
  isPushSupported,
  isVapidPublicKeyConfigured,
  subscribeToPush,
  unsubscribeFromPush,
  getPushStatus,
  togglePushEnabled,
} from '../../lib/push.js';
import { Button } from '../ui/button.js';
import { cn } from '../../lib/cn.js';

type OptInState = 'unsupported' | 'loading' | 'off' | 'on' | 'denied';

export function PushOptIn({ className }: { className?: string }) {
  const { api, user } = useAuth();
  const [state, setState] = useState<OptInState>('loading');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!isVapidPublicKeyConfigured() || !isPushSupported()) {
      setState('unsupported');
      return;
    }
    const perm = getNotificationPermission();
    if (perm === 'denied') {
      setState('denied');
      return;
    }
    if (!user) {
      setState('off');
      return;
    }
    try {
      const status = await getPushStatus(api);
      setState(status.enabled && status.count > 0 ? 'on' : 'off');
    } catch {
      setState('off');
    }
  }, [api, user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onToggle = async () => {
    if (busy || state === 'unsupported' || state === 'denied' || !user) return;
    setBusy(true);
    try {
      if (state === 'on') {
        await togglePushEnabled(api, false);
        await unsubscribeFromPush(api);
        setState('off');
      } else {
        const sub = await subscribeToPush(api);
        if (sub) {
          setState('on');
        } else if (getNotificationPermission() === 'denied') {
          setState('denied');
        }
      }
    } catch (err) {
      console.error('[PushOptIn] toggle failed', err);
    } finally {
      setBusy(false);
    }
  };

  if (state === 'unsupported' || state === 'loading') {
    return null;
  }

  const label =
    state === 'on'
      ? 'Push-Benachrichtigungen deaktivieren'
      : state === 'denied'
        ? 'Push-Benachrichtigungen blockiert (Browser-Einstellungen)'
        : 'Push-Benachrichtigungen aktivieren';

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(className)}
      onClick={() => void onToggle()}
      disabled={busy || state === 'denied' || !user}
      aria-label={label}
      title={label}
      data-testid="push-opt-in"
      data-state={state}
    >
      <span className="material-symbols-outlined" aria-hidden="true">
        {state === 'on' ? 'notifications_active' : 'notifications'}
      </span>
    </Button>
  );
}
