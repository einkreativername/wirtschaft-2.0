/**
 * Search-Routes (Welle 5 Plan 03)
 *
 * Public Routes (no auth):
 * - GET /search?q=Apfel&type=all&subcategory=LANDWIRTSCHAFT&verified=true&lat=47.66&lng=9.18&radiusKm=50&sortBy=relevance&limit=20&offset=0
 * - GET /search/suggestions?q=Apf&limit=10
 *
 * Beide Routes sind public — Suche ist die Top-of-Funnel-Discovery,
 * kein Account-Zwang. (Welle 6: erweiterte Suche mit personalisierten Filtern)
 */
import { Router } from 'express';
import { z } from 'zod';
import { search, getSuggestions, searchSchema } from '../modules/search/searchService.js';
import { sendError } from '../lib/error.js';

export const searchRouter: Router = Router();

/**
 * Coerce raw query-string into the typed SearchOptions.
 * - verified: "true"/"false" → boolean, missing → undefined (uses default)
 * - lat/lng/radiusKm/limit/offset: numeric or undefined
 * - q/type/subcategory/sortBy: string or undefined (use defaults from schema)
 */
function parseSearchQuery(q: Record<string, unknown>) {
  return searchSchema.parse({
    q: typeof q.q === 'string' ? q.q : undefined,
    type: typeof q.type === 'string' ? q.type : undefined,
    subcategory: typeof q.subcategory === 'string' ? q.subcategory : undefined,
    verified: q.verified === 'true' ? true : q.verified === 'false' ? false : undefined,
    lat: q.lat ? Number(q.lat) : undefined,
    lng: q.lng ? Number(q.lng) : undefined,
    radiusKm: q.radiusKm ? Number(q.radiusKm) : undefined,
    sortBy: typeof q.sortBy === 'string' ? q.sortBy : undefined,
    limit: q.limit ? Number(q.limit) : undefined,
    offset: q.offset ? Number(q.offset) : undefined,
  });
}

searchRouter.get('/search', async (req, res) => {
  try {
    const opts = parseSearchQuery(req.query);
    const result = await search(opts);
    res.json(result);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return sendError(res, 400, 'Invalid query', 'VALIDATION', err.issues);
    }
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});

searchRouter.get('/search/suggestions', async (req, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const limit = req.query.limit ? Number(req.query.limit) : 10;
    const suggestions = await getSuggestions(q, limit);
    res.json({ suggestions });
  } catch (err) {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});
