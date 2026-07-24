/**
 * Municipal dashboard routes (Welle 6 #6.5 / Plan 08)
 * GET /municipal/dashboard?region=
 * Access: MUNICIPAL | ADMIN
 */
import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { sendError } from '../lib/error.js';
import { getMunicipalDashboard } from '../modules/municipal/municipalStatsService.js';

export const municipalRouter: Router = Router();

municipalRouter.use(requireAuth(), requireRole(['MUNICIPAL', 'ADMIN']));

municipalRouter.get('/dashboard', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = z
      .object({
        region: z.string().min(1).max(128).optional(),
      })
      .parse(req.query);
    const data = getMunicipalDashboard(query.region ?? 'Musterregion');
    res.json(data);
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    next(err);
  }
});
