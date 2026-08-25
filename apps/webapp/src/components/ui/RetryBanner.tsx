import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useOnlineStatus } from '@/lib/useOnlineStatus';
import { cn } from '@/lib/cn';

export interface RetryBannerProps {
  /** TanStack-Query-Keys, die bei Retry invalidiert werden sollen. Default: alle */
  invalidateAll?: boolean;
  /** Initial-Delay in ms vor dem ersten Retry-Versuch (default: 3000) */
  retryDelayMs?: number;
  /** Test-Hook */
  testId?: string;
}

/**
 * RetryBanner — W13-1 — Top-Banner für Network-Failures.
 *
 * Erscheint, wenn navigator.onLine === false.
 * Auto-Retry: invalidiert Queries, sobald wieder online.
 * Manueller Retry-Button als Fallback.
 */
export function RetryBanner({
  invalidateAll = true,
  retryDelayMs = 3000,
  testId = 'retry-banner',
}: RetryBannerProps) {
  const online = useOnlineStatus();
  const qc = useQueryClient();
  const [retrying, setRetrying] = useState(false);
  const [lastRetryAt, setLastRetryAt] = useState<number | null>(null);

  // Auto-Retry sobald wieder online (mit debounce)
  useEffect(() => {
    if (!online || lastRetryAt === null) return;
    const elapsed = Date.now() - lastRetryAt;
    if (elapsed < retryDelayMs) return;

    const timer = setTimeout(() => {
      void qc.invalidateQueries();
      setRetrying(false);
    }, retryDelayMs);
    setRetrying(true);
    return () => clearTimeout(timer);
  }, [online, lastRetryAt, retryDelayMs, qc]);

  if (online) return null;

  function handleManualRetry() {
    if (invalidateAll) {
      void qc.invalidateQueries();
    }
    setLastRetryAt(Date.now());
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid={testId}
      className={cn(
        'sticky top-0 z-50 w-full bg-amber-100 text-amber-900 border-b border-amber-300',
        'px-4 py-2 flex items-center justify-center gap-3 text-sm',
      )}
    >
      <span className="material-symbols-outlined text-base" aria-hidden="true">wifi_off</span>
      <span>
        Verbindung fehlgeschlagen — wir versuchen es automatisch erneut, sobald du wieder online bist.
      </span>
      <button
        type="button"
        onClick={handleManualRetry}
        disabled={retrying}
        data-testid={`${testId}-retry`}
        className="underline hover:no-underline disabled:opacity-50"
      >
        {retrying ? 'Versuche…' : 'Jetzt erneut versuchen'}
      </button>
    </div>
  );
}
