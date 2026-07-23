import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { z, type ZodSchema } from 'zod';
import { sendError } from '../lib/error.js';

/**
 * validateBody — Validiert req.body gegen ein Zod-Schema.
 * Wirft 400 + detaillierte Errors bei Validation-Fail.
 */
export function validateBody<T>(schema: ZodSchema<T>): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', result.error.flatten());
      return;
    }
    req.body = result.data;
    next();
  };
}

/**
 * validateQuery — Validiert req.query gegen ein Zod-Schema.
 */
export function validateQuery<T>(schema: ZodSchema<T>): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      sendError(res, 400, 'Invalid query parameters', 'VALIDATION', result.error.flatten());
      return;
    }
    (req as Request & { validatedQuery: T }).validatedQuery = result.data;
    next();
  };
}

// Re-export zod für Convenience
export { z };
