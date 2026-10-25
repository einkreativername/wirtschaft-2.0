/**
 * useWebSocket — Socket.io-Client (Welle 9 Plan 03)
 *
 * Verbindet sich mit dem Server, authentifiziert mit JWT.
 * Ersetzt 10s-Polling durch Echtzeit-Updates.
 */
import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import { useAuth } from './auth-context';
import { API_BASE, resolveSocketIoEndpoint } from './api';

export type WsEvent = 'order:status' | 'notification:new' | 'message:new';

export function useWebSocket(handlers: Partial<Record<WsEvent, (payload: unknown) => void>>): {
  subscribeThread: (threadId: number) => void;
  unsubscribeThread: (threadId: number) => void;
  subscribeOrder: (orderId: number) => void;
  unsubscribeOrder: (orderId: number) => void;
} {
  const { api, isAuthenticated } = useAuth();
  const socketRef = useRef<Socket | null>(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;

    async function connect() {
      try {
        // Get fresh token for socket auth
        const token = await api.request<{ accessToken?: string }>('/auth/refresh', { method: 'POST' })
          .then((d) => d.accessToken)
          .catch(() => null);
        if (!token || cancelled) return;

        const endpoint = resolveSocketIoEndpoint(API_BASE, window.location.origin);
        const sock = io(endpoint.url, {
          path: endpoint.path,
          auth: { token },
          transports: ['websocket', 'polling'],
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
        });
        socketRef.current = sock;

        sock.on('connect', () => {
          // Connected — handlers via ref to avoid stale closures
        });
        sock.on('order:status', (p) => handlersRef.current['order:status']?.(p));
        sock.on('notification:new', (p) => handlersRef.current['notification:new']?.(p));
        sock.on('message:new', (p) => handlersRef.current['message:new']?.(p));

        sock.on('disconnect', (reason) => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          void reason;
          // Auto-reconnect (socket.io handles reconnection via `reconnection: true`)
        });

        sock.on('connect_error', (err) => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          void err;
          // Silent — falls WS nicht verfügbar, fallback zu Polling
        });
      } catch {
        // ignore
      }
    }
    connect();

    return () => {
      cancelled = true;
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [isAuthenticated, api]);

  return {
    subscribeThread: (threadId: number) => socketRef.current?.emit('thread:subscribe', threadId),
    unsubscribeThread: (threadId: number) => socketRef.current?.emit('thread:unsubscribe', threadId),
    subscribeOrder: (orderId: number) => socketRef.current?.emit('order:subscribe', orderId),
    unsubscribeOrder: (orderId: number) => socketRef.current?.emit('order:unsubscribe', orderId),
  };
}
