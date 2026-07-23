import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { sendError } from '../lib/error.js';
import { geocodingService } from '../modules/geo/geocodingService.js';
import { discoverService } from '../modules/geo/discoverService.js';

const router: Router = Router();

// ─── GET /geocode?q=Demmin&limit=5 ─────────────────────

const geocodeQuerySchema = z.object({
  q: z.string().min(2).max(200),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

router.get('/geocode', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { q, limit } = geocodeQuerySchema.parse(req.query);
    const results = await geocodingService.forward(q, { limit });
    res.json({ results });
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Invalid query', 'VALIDATION', err.flatten());
      return;
    }
    next(err);
  }
});

// ─── GET /reverse?lat=&lng= ────────────────────────────

const reverseQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

router.get('/reverse', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { lat, lng } = reverseQuerySchema.parse(req.query);
    const result = await geocodingService.reverse(lat, lng);
    res.json({ result });
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Invalid query', 'VALIDATION', err.flatten());
      return;
    }
    next(err);
  }
});

// ─── GET /discover?lat=&lng=&radius=50&types=groups,products ──

const discoverQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().positive().max(500).default(50),
  types: z.string().optional().transform((s) => {
    if (!s) return undefined;
    const arr = s.split(',').map((t) => t.trim());
    return arr.filter((t): t is 'groups' | 'products' => t === 'groups' || t === 'products');
  }),
  category: z.string().optional(),
  subcategory: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
});

router.get('/discover', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const params = discoverQuerySchema.parse(req.query);
    const result = await discoverService.discover({
      lat: params.lat,
      lng: params.lng,
      radiusKm: params.radiusKm,
      types: params.types as Array<'groups' | 'products'> | undefined,
      category: params.category,
      subcategory: params.subcategory,
      limit: params.limit,
    });
    res.json(result);
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Invalid query', 'VALIDATION', err.flatten());
      return;
    }
    next(err);
  }
});

export default router;
