/**
 * Review-Routes (Welle 7 Plan 02)
 *
 * - POST   /products/:id/reviews    — Neues Review (auth)
 * - GET    /products/:id/reviews    — Liste paginiert + sort (public)
 * - GET    /products/:id/rating     — Aggregate (public)
 * - GET    /users/me/reviews        — Eigene Reviews (auth)
 * - DELETE /reviews/:id             — Eigenes Review löschen (auth)
 * - POST   /reviews/:id/helpful     — Helpful-Toggle (auth) — Welle 11 #11-8
 */
import { Router, type Response } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { reviewService } from '../modules/reviews/reviewService.js';
import { toggleHelpful } from '../modules/reviews/reviewHelpfulService.js';
import { sendError, NotFoundError, ForbiddenError, BadRequestError, ConflictError } from '../lib/error.js';

export const reviewRouter: Router = Router();

const createBody = z.object({
  productId: z.number().int().positive(),
  orderId: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(200).optional(),
  body: z.string().max(2000).optional(),
});

const requireAuthMw = requireAuth();

function handleError(err: unknown, res: Response) {
  if (err instanceof z.ZodError) {
    return sendError(res, 400, 'Invalid input', 'VALIDATION', err.issues);
  }
  if (err instanceof NotFoundError) return sendError(res, 404, err.message, 'NOT_FOUND');
  if (err instanceof ForbiddenError) return sendError(res, 403, err.message, 'FORBIDDEN');
  if (err instanceof BadRequestError) return sendError(res, 400, err.message, 'BAD_REQUEST');
  if (err instanceof ConflictError) return sendError(res, 409, err.message, 'CONFLICT');
  console.error('Review error:', err);
  return sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
}

reviewRouter.post('/products/:id/reviews', requireAuthMw, async (req, res) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isFinite(productId) || productId <= 0) {
      return sendError(res, 400, 'Invalid product id', 'BAD_REQUEST');
    }
    const body = createBody.parse({ ...req.body, productId });
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const created = await reviewService.create(userId, body);
    res.status(201).json({ review: created });
  } catch (err) {
    handleError(err, res);
  }
});

reviewRouter.get('/products/:id/reviews', async (req, res) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isFinite(productId) || productId <= 0) {
      return sendError(res, 400, 'Invalid product id', 'BAD_REQUEST');
    }
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 10)));
    // Welle 11 #11-8: sort=newest (default) | helpful
    const sort = req.query.sort === 'helpful' ? 'helpful' : 'newest';
    const result = await reviewService.listForProduct(productId, page, limit, sort);
    res.json({ ...result, page, limit, sort });
  } catch (err) {
    handleError(err, res);
  }
});

reviewRouter.get('/products/:id/rating', async (req, res) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isFinite(productId) || productId <= 0) {
      return sendError(res, 400, 'Invalid product id', 'BAD_REQUEST');
    }
    const rating = await reviewService.getProductRating(productId);
    res.json({
      rating: rating ?? {
        productId,
        reviewCount: 0,
        avgRating: 0,
        minRating: null,
        maxRating: null,
        count5: 0, count4: 0, count3: 0, count2: 0, count1: 0,
      },
    });
  } catch (err) {
    handleError(err, res);
  }
});

reviewRouter.get('/users/me/reviews', requireAuthMw, async (req, res) => {
  try {
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 10)));
    const items = await reviewService.listForUser(userId, page, limit);
    res.json({ items, page, limit });
  } catch (err) {
    handleError(err, res);
  }
});

reviewRouter.delete('/reviews/:id', requireAuthMw, async (req, res) => {
  try {
    const reviewId = Number(req.params.id);
    if (!Number.isFinite(reviewId) || reviewId <= 0) {
      return sendError(res, 400, 'Invalid review id', 'BAD_REQUEST');
    }
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const isAdmin = (req as AuthenticatedRequest).user.role === 'ADMIN';
    await reviewService.delete(userId, reviewId, isAdmin);
    res.status(204).end();
  } catch (err) {
    handleError(err, res);
  }
});

// Welle 11 #11-8: Helpful-Toggle
reviewRouter.post('/reviews/:id/helpful', requireAuthMw, async (req, res) => {
  try {
    const reviewId = Number(req.params.id);
    if (!Number.isFinite(reviewId) || reviewId <= 0) {
      return sendError(res, 400, 'Invalid review id', 'BAD_REQUEST');
    }
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const result = await toggleHelpful(reviewId, userId);
    res.json({ helpful: result.helpful, count: result.count });
  } catch (err) {
    handleError(err, res);
  }
});
