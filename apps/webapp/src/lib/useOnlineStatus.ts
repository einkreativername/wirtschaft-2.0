import { useEffect, useState } from 'react';

/**
 * useOnlineStatus — W13-1 — Returns whether the browser is currently online.
 *
 * Nutzt `navigator.onLine` + 'online'/'offline' Event-Listener.
 * Initial-Wert: navigator.onLine (true auf Server-Render-Fallback).
 *
 * SSR-safe: gibt im Nicht-Browser-Kontext `true` zurück.
 */
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState<boolean>(() => {
    if (typeof navigator === 'undefined') return true;
    return navigator.onLine;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    function handleOnline() {
      setOnline(true);
    }
    function handleOffline() {
      setOnline(false);
    }
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return online;
}
