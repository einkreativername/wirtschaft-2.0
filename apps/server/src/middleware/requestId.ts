import { randomUUID } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

/**
 * Request-ID-Middleware: Setzt einen X-Request-Id-Header für Tracing.
 *
 * - Wenn Client X-Request-Id mitschickt: verwenden (für Distributed-Tracing)
 * - Sonst: neue UUID generieren
 * - Header wird auch in Response zurückgegeben
 */
export const requestIdMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const incoming = req.headers['x-request-id'];
  const requestId = (typeof incoming === 'string' && incoming.length > 0) ? incoming : randomUUID();
  req.headers['x-request-id'] = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
};
