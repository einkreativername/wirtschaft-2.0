/**
 * Public (unauthenticated) routes — Welle 6
 * POST /public/beta-signup
 * GET  /public/status  (aggregates health for Status page)
 */
import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { sendError, DomainError } from '../lib/error.js';
import { createBetaSignup } from '../modules/beta/betaSignupService.js';
import { getReadiness, getLiveness } from '../lib/health.js';

export const publicRouter: Router = Router();

const SERVICE = 'wirtschaft-server';
const VERSION = '0.1.0';
const startTime = Date.now();

publicRouter.post('/public/beta-signup', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = z
      .object({
        email: z.string().email(),
        name: z.string().max(128).optional(),
        roleInterest: z.enum(['CONSUMER', 'PRODUCER', 'MUNICIPAL']).optional(),
        message: z.string().max(2000).optional(),
      })
      .parse(req.body);

    const signup = await createBetaSignup(body);
    res.status(201).json({
      ok: true,
      id: signup.id,
      message: 'Thanks for signing up! We will be in touch.',
    });
  } catch (err) {
    if (err instanceof DomainError) {
      sendError(res, err.statusCode, err.message, err.code);
      return;
    }
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    next(err);
  }
});

publicRouter.get('/public/status', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const live = getLiveness(SERVICE);
    const ready = await getReadiness({
      service: SERVICE,
      version: VERSION,
      startTime,
    });
    res.status(ready.status === 'ready' ? 200 : 503).json({
      ...live,
      ...ready,
      checks: ready.checks,
    });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/public/settings', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const { getPublicSettings } = await import('../modules/admin/settingsService.js');
    const settings = await getPublicSettings();
    res.json(settings);
  } catch (err) {
    next(err);
  }
});
