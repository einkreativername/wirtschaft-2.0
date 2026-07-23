# Welle 3 Plan 01: Socket.io + Redis-PubSub-Bridge

> **Status:** Draft | **Repo:** wirtschaft-server | **Aufwand:** 1.5 Tage
> **Spec:** `docs/superpowers/specs/welle-3/README.md`

## Goal

Socket.io-Server auf demselben HTTP-Server mit JWT-Handshake + Redis-PubSub-Bridge für Cross-Server-Broadcast.

## Architecture

```
src/realtime/
├── io.ts           # Socket.io-Server-Init
├── bridge.ts       # Redis-PubSub-Listener
├── events.ts       # Event-Type-Definitions
└── __tests__/
```

## Task 1: Socket.io-Init (io.ts)

**Files:**
- Create: `src/realtime/io.ts`
- Create: `src/realtime/events.ts`
- Create: `src/realtime/__tests__/io.test.ts`

**events.ts (Skizze):**
```typescript
export type RealtimeEvent =
  | { type: 'order:status-changed'; payload: { orderId: bigint; status: string; userId: bigint } }
  | { type: 'order:new'; payload: { orderId: bigint; producerId: bigint } }
  | { type: 'stock:changed'; payload: { offerId: bigint; newStock: number; producerId: bigint } }
  | { type: 'slot:capacity-changed'; payload: { slotId: bigint; current: number; max: number } }
  | { type: 'pickup:hours-changed'; payload: { locationId: bigint } }
  | { type: 'producer:verified'; payload: { producerId: bigint; userId: bigint } };
```

**io.ts (Skizze):**
```typescript
import { Server as IoServer, Socket } from 'socket.io';
import type { Server as HttpServer } from 'node:http';
import { createAdapter } from '@socket.io/redis-adapter';
import { verifyAccessToken } from '../lib/auth';
import { redisConnection } from '../lib/queues';
import { logger } from '../lib/logger';
import { EVENTS_CHANNEL } from './bridge';

let io: IoServer | null = null;

export function initSocketServer(httpServer: HttpServer): IoServer {
  if (io) return io;

  io = new IoServer(httpServer, {
    cors: { origin: process.env.CORS_ORIGIN, credentials: true },
    path: '/ws',
  });

  // Redis-Adapter (Multi-Server-Broadcast)
  const pubClient = redisConnection.duplicate();
  const subClient = redisConnection.duplicate();
  io.adapter(createAdapter(pubClient, subClient));

  // JWT-Handshake
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Missing auth token'));
    try {
      const payload = verifyAccessToken(token);
      socket.data.userId = payload.sub;
      socket.data.role = payload.role;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const userId = socket.data.userId as string;
    // Per-User-Room
    socket.join(`user:${userId}`);

    logger.info({ userId, socketId: socket.id }, 'socket connected');

    socket.on('disconnect', (reason) => {
      logger.info({ userId, socketId: socket.id, reason }, 'socket disconnected');
    });
  });

  return io;
}

export function getIo(): IoServer {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
}
```

**Tests:**
- Socket connect without token: rejected
- Socket connect with valid token: connected
- Socket connect with invalid token: rejected
- Per-User-Room: socket joins `user:${userId}`

## Task 2: Redis-PubSub-Bridge (bridge.ts)

**Files:**
- Create: `src/realtime/bridge.ts`

**bridge.ts (Skizze):**
```typescript
import IORedis from 'ioredis';
import { getIo } from './io';
import { logger } from '../lib/logger';

export const EVENTS_CHANNEL = 'wirtschaft:events';

let bridgeStarted = false;
let subscriber: IORedis | null = null;

export async function startBridge() {
  if (bridgeStarted) return;
  bridgeStarted = true;

  const REDIS_URL = process.env.REDIS_URL;
  if (!REDIS_URL) throw new Error('REDIS_URL required');

  subscriber = new IORedis(REDIS_URL);
  await subscriber.subscribe(EVENTS_CHANNEL);

  subscriber.on('message', (channel, message) => {
    if (channel !== EVENTS_CHANNEL) return;
    try {
      const event = JSON.parse(message);
      const { type, payload } = event;
      routeEvent(type, payload);
    } catch (err) {
      logger.error({ err, message }, 'failed to parse event');
    }
  });

  logger.info('Realtime-Bridge started');
}

function routeEvent(type: string, payload: any) {
  const io = getIo();
  switch (type) {
    case 'order:status-changed':
      // Notify consumer
      io.to(`user:${payload.userId}`).emit(type, payload);
      break;
    case 'order:new':
      // Notify all producers in this order (multi-producer)
      // For simplicity: notify single producer
      io.to(`user:${payload.producerUserId}`).emit(type, payload);
      break;
    case 'stock:changed':
      io.to(`user:${payload.producerUserId}`).emit(type, payload);
      break;
    case 'slot:capacity-changed':
      // Broadcast to all (Consumer-Map)
      io.emit(type, payload);
      break;
    case 'pickup:hours-changed':
      io.emit(type, payload);
      break;
    case 'producer:verified':
      io.to(`user:${payload.userId}`).emit(type, payload);
      break;
  }
}

export async function publishEvent(type: string, payload: any) {
  // Use the same Redis-Connection from queues.ts
  const { redisConnection } = await import('../lib/queues');
  await redisConnection.publish(EVENTS_CHANNEL, JSON.stringify({ type, payload }));
}
```

## Task 3: Integration in index.ts

**Modify:** `src/index.ts`

```typescript
import { createServer } from 'node:http';
import { createApp } from './app';
import { initSocketServer } from './realtime/io';
import { startBridge } from './realtime/bridge';
import { logger } from './lib/logger';
import { shutdownWorkers } from './lib/queues';

const port = Number(process.env.PORT ?? 3001);
const app = createApp();
const httpServer = createServer(app);
const io = initSocketServer(httpServer);

httpServer.listen(port, () => {
  logger.info({ port }, 'wirtschaft-server listening (HTTP + WS)');
});

startBridge().then(() => {
  logger.info('realtime bridge active');
});

async function shutdown(signal: string) {
  logger.info({ signal }, 'shutdown');
  io.close();
  httpServer.close();
  await shutdownWorkers();
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
```

## Task 4: Service-Hook-Pattern (publishEvent)

**Modify:** Pro Service: nach State-Changing-Operation `publishEvent()` aufrufen

Beispiel in `orderService.updateStatus`:
```typescript
async updateStatus(orderId: bigint, userId: string, event: TransitionEvent) {
  // ... existing transition logic
  const [updated] = await db.update(orders).set({ status: newStatus }).where(...).returning();
  // Publish event
  await publishEvent('order:status-changed', {
    orderId: updated.id, status: newStatus, userId: String(updated.userId),
  });
  return updated;
}
```

## Task 5: Tests

**Files:**
- Create: `src/realtime/__tests__/bridge.test.ts`

**Tests:**
- publishEvent triggers Redis-Publish
- bridge subscribes + routes events to correct rooms
- Token-less socket connect: rejected
- Token-based socket: per-user-room created

## Definition of Done

- [ ] Socket.io läuft auf `/ws`
- [ ] JWT-Handshake verifiziert
- [ ] Per-User-Rooms funktionieren
- [ ] Redis-PubSub-Bridge routet 7 Event-Typen
- [ ] Graceful-Shutdown schließt IO + HTTP + Workers
- [ ] Tests: ≥ 80% Coverage
- [ ] All Quality-Gates PASSED
