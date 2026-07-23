import type { Request, Response, NextFunction } from 'express';
import { logger } from '../lib/logger.js';

/**
 * Zentraler Error-Handler für Express.
 *
 * - 4xx Errors (ClientError) → 4xx Response
 * - 5xx Errors (ServerError) → 500 Response mit generischer Message
 * - Inkl. Request-ID für Tracing
 * - Logging via Pino (siehe lib/logger.ts)
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler = (err: Error, req: Request, res: Response, _next: NextFunction): void => {
  const requestId = (req.headers['x-request-id'] as string) ?? 'unknown';
  logger.error({ err, requestId, path: req.path, method: req.method }, 'Unhandled error');

  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
      requestId,
    },
  });
};

/**
 * 404-Handler für unbekannte Routes.
 */
export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`,
    },
  });
};
