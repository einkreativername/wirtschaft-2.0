/**
 * Favoriten-Routes (Welle 7 Plan 03)
 *
 * - GET    /favorites?type=group|product        — Liste (auth)
 * - POST   /favorites                            — Toggle (auth)
 * - DELETE /favorites/:type/:id                  — Entfernen (auth)
 * - GET    /favorites/status?type=...&ids=1,2,3  — Batch-Status (auth)
 */
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { favoriteService } from '../modules/favorites/favoriteService.js';
import { sendError, BadRequestError } from '../lib/error.js';

export const favoriteRouter: Router = Router();
const requireAuthMw = requireAuth();

const toggleBody = z.object({
  targetType: z.enum(['group', 'product']),
  targetId: z.number().int().positive(),
});

favoriteRouter.get('/favorites', requireAuthMw, async (req, res) => {
  try {
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const targetType = req.query.type === 'group' || req.query.type === 'product' ? req.query.type : undefined;
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 20)));
    const result = await favoriteService.list(userId, { targetType, page, limit });
    res.json(result);
  } catch (err) {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});

favoriteRouter.post('/favorites', requireAuthMw, async (req, res) => {
  try {
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const body = toggleBody.parse(req.body);
    const result = await favoriteService.toggle(userId, body);
    res.json(result);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return sendError(res, 400, 'Invalid input', 'VALIDATION', err.issues);
    }
    if (err instanceof BadRequestError) return sendError(res, 400, err.message, 'BAD_REQUEST');
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});

favoriteRouter.delete('/favorites/:type/:id', requireAuthMw, async (req, res) => {
  try {
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const { type, id } = req.params;
    if (type !== 'group' && type !== 'product') return sendError(res, 400, 'Invalid type', 'BAD_REQUEST');
    const targetId = Number(id);
    if (!Number.isFinite(targetId) || targetId <= 0) return sendError(res, 400, 'Invalid id', 'BAD_REQUEST');
    await favoriteService.remove(userId, type, targetId);
    res.status(204).end();
  } catch (err) {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});

favoriteRouter.get('/favorites/status', requireAuthMw, async (req, res) => {
  try {
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const type = req.query.type;
    const idsParam = req.query.ids;
    if (type !== 'group' && type !== 'product') return sendError(res, 400, 'Invalid type', 'BAD_REQUEST');
    if (typeof idsParam !== 'string') return sendError(res, 400, 'Missing ids', 'BAD_REQUEST');
    const ids = idsParam.split(',').map(Number).filter((n) => Number.isFinite(n) && n > 0);
    const favorited = await favoriteService.getFavoritedIds(userId, type, ids);
    res.json({ favorited: Array.from(favorited) });
  } catch (err) {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});
