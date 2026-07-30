import type { Request, Response, NextFunction } from 'express';
import { logger } from '../lib/logger.js';
import { DomainError, NotFoundError, BadRequestError, ForbiddenError, ConflictError } from '../lib/error.js';

/**
 * Zentraler Error-Handler für Express.
 *
 * - 4xx DomainErrors (NotFoundError, BadRequestError, ForbiddenError, ConflictError) → 4xx Response
 * - 5xx Errors (ServerError) → 500 Response mit generischer Message
 * - Inkl. Request-ID für Tracing
 * - Logging via Pino (siehe lib/logger.ts)
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler = (err: Error, req: Request, res: Response, _next: NextFunction): void => {
  const requestId = (req.headers['x-request-id'] as string) ?? 'unknown';

  if (err instanceof NotFoundError) {
    logger.warn({ err, requestId, path: req.path, method: req.method }, 'Not found');
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: err.message, requestId },
    });
    return;
  }

  if (err instanceof BadRequestError) {
    logger.warn({ err, requestId, path: req.path, method: req.method }, 'Bad request');
    res.status(400).json({
      error: { code: 'BAD_REQUEST', message: err.message, requestId },
    });
    return;
  }

  if (err instanceof ForbiddenError) {
    logger.warn({ err, requestId, path: req.path, method: req.method }, 'Forbidden');
    res.status(403).json({
      error: { code: 'FORBIDDEN', message: err.message, requestId },
    });
    return;
  }

  if (err instanceof ConflictError) {
    logger.warn({ err, requestId, path: req.path, method: req.method }, 'Conflict');
    res.status(409).json({
      error: { code: 'CONFLICT', message: err.message, requestId },
    });
    return;
  }

  if (err instanceof DomainError) {
    logger.warn({ err, requestId, path: req.path, method: req.method }, 'Domain error');
    res.status(400).json({
      error: { code: 'BAD_REQUEST', message: err.message, requestId },
    });
    return;
  }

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
