/**
 * Newsletter-Routes (Welle 11 #11-5)
 *
 * Public (kein Auth, aber Rate-Limited via globalem rateLimiter):
 *   POST /api/newsletter/subscribe
 *   GET  /api/newsletter/verify?token=...
 *   GET  /api/newsletter/unsubscribe?token=...
 *
 * Admin:
 *   GET /admin/newsletter/stats
 */
import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { sendError, DomainError } from '../lib/error.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { newsletterService } from '../modules/newsletter/newsletterService.js';
import { logger } from '../lib/logger.js';

export const newsletterRouter: Router = Router();

/** Public POST: subscribe */
newsletterRouter.post('/api/newsletter/subscribe', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = z
      .object({
        email: z.string().email().max(255),
        locale: z.enum(['de', 'en']).default('de'),
        source: z.string().max(50).optional(),
      })
      .parse(req.body);

    const result = await newsletterService.subscribe(body);
    res.status(202).json({
      ok: true,
      status: result.status,
      // Token nur zurückgeben, wenn Verification gemailt wurde (für Test-Endpoints)
      ...(process.env.NODE_ENV === 'test' && result.verifyToken
        ? { verifyToken: result.verifyToken }
        : {}),
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    if (err instanceof DomainError) {
      sendError(res, err.statusCode, err.message, err.code);
      return;
    }
    logger.warn({ err }, 'newsletterRouter.subscribe failed');
    next(err);
  }
});

/**
 * Public GET: verify (Double-Opt-In).
 * `/newsletter/verify` ist derselbe Handler nach Prefix-Strip von `/api`
 * (Mail-Link `{PUBLIC_WEBAPP_URL}/api/newsletter/verify`).
 */
newsletterRouter.get(['/api/newsletter/verify', '/newsletter/verify'], async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = z.object({ token: z.string().min(32).max(64) }).parse(req.query);
    const result = await newsletterService.verify(query.token);
    if (result.ok) {
      res.json({ ok: true, email: result.email });
    } else {
      res.status(400).json({ ok: false, reason: result.reason });
    }
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    next(err);
  }
});

/** Public GET: unsubscribe. Alias ohne `/api` für denselben Prefix-Strip. */
newsletterRouter.get(['/api/newsletter/unsubscribe', '/newsletter/unsubscribe'], async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = z.object({ token: z.string().min(32).max(64) }).parse(req.query);
    const result = await newsletterService.unsubscribe(query.token);
    if (result.ok) {
      res.json({ ok: true, email: result.email });
    } else {
      res.status(400).json({ ok: false, reason: result.reason });
    }
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    next(err);
  }
});

/** Admin GET: stats — Router wird unter /admin/newsletter gemounted (siehe app.ts). */
const adminNewsletterRouter: Router = Router();
adminNewsletterRouter.use(requireAuth(), requireRole('ADMIN'));

adminNewsletterRouter.get(
  '/stats',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const stats = await newsletterService.getStats();
      res.json(stats);
    } catch (err) {
      next(err);
    }
  },
);

export { adminNewsletterRouter };
