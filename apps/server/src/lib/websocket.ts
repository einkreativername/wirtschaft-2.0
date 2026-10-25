/**
 * WebSocket-Server (Welle 9 Plan 03)
 *
 * Socket.io mit JWT-Auth. Channels:
 * - user:{userId} — private notifications
 * - thread:{threadId} — Messages in einem Thread
 * - order:{orderId} — Status-Updates
 * - notifications:{userId} — Notification-Center Live-Updates
 */
import { Server as SocketIOServer, type Socket } from 'socket.io';
import { Server as HttpServer } from 'node:http';
import { verifyAccessToken } from './auth.js';
import { logger } from './logger.js';
import { getCorsOrigins } from '../middleware/cors.js';

let io: SocketIOServer | null = null;

export interface AuthedSocket extends Socket {
  data: {
    userId: number;
    role: string;
  };
}

export function initWebSocket(httpServer: HttpServer): SocketIOServer {
  if (io) return io;

  const socketOrigins = getCorsOrigins();
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: socketOrigins.length > 0 ? socketOrigins : false,
      credentials: true,
    },
    path: '/socket.io',
  });

  // Auth-Middleware: JWT aus handshake.auth.token lesen
  io.use((socket, next) => {
    try {
      const token = (socket.handshake.auth as { token?: string })?.token;
      if (!token) return next(new Error('Missing auth token'));
      const payload = verifyAccessToken(token);
      if (!payload) return next(new Error('Invalid token'));
      socket.data.userId = Number(payload.sub);
      socket.data.role = payload.role ?? 'CONSUMER';
      next();
    } catch (err) {
      logger.warn({ err }, 'WebSocket auth failed');
      next(new Error('Auth failed'));
    }
  });

  io.on('connection', (socket: AuthedSocket) => {
    const userId = socket.data.userId;
    logger.info({ userId, socketId: socket.id }, 'WebSocket connected');

    // Auto-Join private user-channel
    socket.join(`user:${userId}`);
    socket.join(`notifications:${userId}`);

    // Subscribe to thread
    socket.on('thread:subscribe', (threadId: number) => {
      socket.join(`thread:${threadId}`);
    });
    socket.on('thread:unsubscribe', (threadId: number) => {
      socket.leave(`thread:${threadId}`);
    });

    // Subscribe to order
    socket.on('order:subscribe', (orderId: number) => {
      socket.join(`order:${orderId}`);
    });
    socket.on('order:unsubscribe', (orderId: number) => {
      socket.leave(`order:${orderId}`);
    });

    socket.on('disconnect', (reason) => {
      logger.info({ userId, socketId: socket.id, reason }, 'WebSocket disconnected');
    });
  });

  logger.info('WebSocket server initialized');
  return io;
}

export function getIO(): SocketIOServer | null {
  return io;
}

/**
 * Public Emit-Helpers (von Services aufgerufen)
 */
export const wsEmit = {
  /** Neue Message in einem Thread → broadcast an alle Subscriber */
  messageNew(threadId: number, payload: { message: unknown; thread: unknown }) {
    io?.to(`thread:${threadId}`).emit('message:new', payload);
  },

  /** Order-Status geändert → broadcast an Producer (Group-Staff) + Consumer */
  orderStatusChanged(orderId: number, consumerId: number, groupStaffIds: number[], payload: unknown) {
    io?.to(`order:${orderId}`).emit('order:status', payload);
    io?.to(`user:${consumerId}`).emit('order:status', payload);
    for (const staffId of groupStaffIds) {
      io?.to(`user:${staffId}`).emit('order:status', payload);
    }
  },

  /** In-App-Notification an einen User */
  notificationNew(userId: number, payload: unknown) {
    io?.to(`notifications:${userId}`).emit('notification:new', payload);
  },
};
