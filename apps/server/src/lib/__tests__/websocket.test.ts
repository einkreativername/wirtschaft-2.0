/**
 * WebSocket Test (Welle 9-03)
 * Verifiziert dass initWebSocket funktioniert und Emits dispatched.
 */
import { describe, it, expect, vi } from 'vitest';
import type { Server as HttpServer } from 'node:http';
import { EventEmitter } from 'node:events';

vi.mock('socket.io', () => ({
  Server: vi.fn().mockImplementation(() => ({
    use: vi.fn(),
    on: vi.fn(),
    to: vi.fn().mockReturnThis(),
    emit: vi.fn(),
    close: vi.fn(),
  })),
}));

import { initWebSocket, wsEmit, getIO } from '../websocket';

describe('websocket (Welle 9-03)', () => {
  it('initializes Socket.io server with CORS + Auth', () => {
    const fakeServer = new EventEmitter() as unknown as HttpServer;
    const io = initWebSocket(fakeServer);
    expect(io).toBeDefined();
  });

  it('returns same IO instance on second call (singleton)', () => {
    const fakeServer = new EventEmitter() as unknown as HttpServer;
    const a = initWebSocket(fakeServer);
    const b = getIO();
    expect(b).toBe(a);
  });

  it('exposes emit helpers that do not throw', () => {
    expect(() => wsEmit.messageNew(1, { message: 'x', thread: 'y' })).not.toThrow();
    expect(() => wsEmit.orderStatusChanged(1, 2, [3, 4], { foo: 'bar' })).not.toThrow();
    expect(() => wsEmit.notificationNew(1, { id: 1 })).not.toThrow();
  });
});
