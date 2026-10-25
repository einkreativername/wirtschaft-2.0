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
  | 'PAYMENTS_UNAVAILABLE'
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

// ─── Domain-Error-Klassen (Welle 5 Plan 06) ─────────────────────

export class DomainError extends Error {
  public statusCode: number;
  public code: ErrorCode;
  constructor(message: string, code: ErrorCode, statusCode: number) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export class NotFoundError extends DomainError {
  constructor(message = 'Not found') {
    super(message, 'NOT_FOUND', 404);
    this.name = 'NotFoundError';
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = 'Forbidden') {
    super(message, 'FORBIDDEN', 403);
    this.name = 'ForbiddenError';
  }
}

export class BadRequestError extends DomainError {
  constructor(message: string) {
    super(message, 'BAD_REQUEST', 400);
    this.name = 'BadRequestError';
  }
}

export class ConflictError extends DomainError {
  constructor(message: string) {
    super(message, 'CONFLICT', 409);
    this.name = 'ConflictError';
  }
}
