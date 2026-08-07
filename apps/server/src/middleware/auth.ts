import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { verifyAccessToken, type JWTPayload, type UserRole } from '../lib/auth.js';
import { sendError } from '../lib/error.js';

export interface AuthenticatedRequest extends Request {
  user: JWTPayload;
}

/**
 * requireAuth — Express-Middleware die ein Bearer-JWT validiert
 * und den decoded Payload an req.user hängt.
 *
 * Usage:
 *   router.get('/me', requireAuth(), (req, res) => { ... });
 */
export function requireAuth(): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendError(res, 401, 'Missing or invalid Authorization header', 'UNAUTHORIZED');
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      sendError(res, 401, 'Missing token', 'UNAUTHORIZED');
      return;
    }
    try {
      const payload = verifyAccessToken(token);
      (req as AuthenticatedRequest).user = payload;
      next();
    } catch {
      sendError(res, 401, 'Invalid or expired token', 'UNAUTHORIZED');
    }
  };
}

/**
 * requireRole — Authorisierungs-Check gegen die User-Rolle.
 * Muss NACH requireAuth() in der Middleware-Chain stehen.
 *
 * Usage:
 *   router.post('/admin', requireAuth(), requireRole('ADMIN'), handler);
 *   router.get('/municipal', requireAuth(), requireRole(['MUNICIPAL', 'ADMIN']), handler);
 */
export function requireRole(role: UserRole | UserRole[]): RequestHandler {
  const allowedRoles = Array.isArray(role) ? role : [role];
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as AuthenticatedRequest).user;
    if (!user) {
      sendError(res, 401, 'Unauthenticated', 'UNAUTHORIZED');
      return;
    }
    // Multi-Role: User darf wenn er mindestens eine der erlaubten Rollen hat.
    // Fallback auf `role` (single) wenn `roles` fehlt (alte Tokens).
    const userRoles = user.roles && user.roles.length > 0 ? user.roles : [user.role];
    if (!userRoles.some((r) => allowedRoles.includes(r))) {
      sendError(res, 403, `Requires role: ${allowedRoles.join(' or ')}`, 'FORBIDDEN');
      return;
    }
    next();
  };
}
