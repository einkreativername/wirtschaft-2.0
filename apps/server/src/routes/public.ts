/**
 * Public (unauthenticated) routes — Welle 6 + Welle Branding #B.12
 * POST /public/beta-signup
 * GET  /public/status         (aggregates health for Status page)
 * GET  /public/settings       (public-readable settings)
 * GET  /public/regions        (Welle Branding #B.12: list ACTIVE pilot regions with 48h-offline status)
 * GET  /public/regions/:slug  (Welle Branding #B.12: detail incl. edge-node health)
 */
import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { sendError, DomainError, NotFoundError } from '../lib/error.js';
import { createBetaSignup } from '../modules/beta/betaSignupService.js';
import { getReadiness, getLiveness } from '../lib/health.js';
import {
  getPublicRegionBySlug,
  listPublicRegions,
} from '../modules/municipal/publicRegionService.js';
import { createRateLimiter } from '../middleware/rate-limit.js';

export const publicRouter: Router = Router();

const SERVICE = 'wirtschaft-server';
const VERSION = '0.1.0';
const startTime = Date.now();

// Welle Branding #B.12: 60 req/min/IP für die öffentliche Regions-Liste.
// Marketing-Page, frische Daten nicht kritisch — drosselt Scraping.
const publicRegionsRateLimit = createRateLimiter({
  windowMs: 60_000,
  max: 60,
  redisPrefix: 'rl:public-regions:',
});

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

// Welle Branding #B.12: Public Pilot-Region-Liste mit 48h-Offline-Status
publicRouter.get(
  '/public/regions',
  publicRegionsRateLimit,
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const regions = await listPublicRegions();
      res.json({ regions });
    } catch (err) {
      next(err);
    }
  },
);

// Welle Branding #B.12: Public Pilot-Region-Detail
publicRouter.get(
  '/public/regions/:slug',
  publicRegionsRateLimit,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const slug = req.params['slug'];
      if (typeof slug !== 'string' || !/^[a-z0-9-]{2,64}$/.test(slug)) {
        return sendError(res, 400, 'Invalid slug', 'VALIDATION');
      }
      try {
        const region = await getPublicRegionBySlug(slug);
        res.json({ region });
      } catch (err) {
        if (err instanceof NotFoundError) {
          return sendError(res, 404, err.message, 'NOT_FOUND');
        }
        throw err;
      }
    } catch (err) {
      next(err);
    }
  },
);
