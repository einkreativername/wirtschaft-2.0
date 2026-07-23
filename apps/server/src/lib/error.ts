import type { Response } from 'express';

export type ErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'CONFLICT'
  | 'INTERNAL_ERROR'
  | 'BAD_REQUEST'
  | 'RATE_LIMITED'
  | 'IDOR_DENIED'
  | 'MESSAGE_NOT_FOUND'
  | 'THREAD_NOT_FOUND'
  | 'THREAD_ACCESS_DENIED'
  | 'MESSAGE_NOT_OWNER';

export interface ErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    details?: unknown;
  };
}

/**
 * Sendet einen standardisierten Error-Response-Body.
 * Konsistentes Format für alle API-Endpoints.
 */
export function sendError(
  res: Response,
  status: number,
  message: string,
  code: ErrorCode,
  details?: unknown,
): void {
  const body: ErrorBody = { error: { code, message } };
  if (details !== undefined) {
    body.error.details = details;
  }
  res.status(status).json(body);
}
