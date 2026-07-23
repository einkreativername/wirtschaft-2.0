import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { sendError } from '../lib/error.js';
import { productService, ProductNotFoundError, GroupMembershipError } from '../modules/catalog/productService.js';
import { PRODUCT_CATEGORIES, PRODUCT_UNITS } from '../db/schema.js';

const router: Router = Router();

const createProductSchema = z.object({
  groupId: z.number().int().positive(),
  name: z.string().min(2).max(255),
  description: z.string().max(2000).optional(),
  category: z.enum(PRODUCT_CATEGORIES),
  unit: z.enum(PRODUCT_UNITS),
  priceCents: z.number().int().positive(),
  stockQuantity: z.number().int().default(0),
  minOrderQuantity: z.number().int().positive().optional(),
  maxOrderQuantity: z.number().int().positive().optional(),
  imageUrl: z.string().url().optional(),
  isOrganic: z.boolean().optional(),
});

const updateProductSchema = createProductSchema.partial().omit({ groupId: true });

const listProductsSchema = z.object({
  category: z.enum(PRODUCT_CATEGORIES).optional(),
  groupId: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

function handleProductError(err: unknown, res: Response): boolean {
  if (err instanceof ProductNotFoundError) {
    sendError(res, err.statusCode, err.message, 'NOT_FOUND');
    return true;
  }
  if (err instanceof GroupMembershipError) {
    sendError(res, err.statusCode, err.message, 'FORBIDDEN');
    return true;
  }
  return false;
}

// ─── GET /products — Marketplace (public) ─────────────────────

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filter = listProductsSchema.parse(req.query);
    const products = await productService.listPublicProducts(filter);
    res.json({ products });
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Invalid query', 'VALIDATION', err.flatten());
      return;
    }
    if (handleProductError(err, res)) return;
    next(err);
  }
});

// ─── GET /products/:id — Product-Detail (public) ─────────────

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid id', 'BAD_REQUEST');
      return;
    }
    const product = await productService.getProductById(id);
    res.json({ product });
  } catch (err) {
    if (handleProductError(err, res)) return;
    next(err);
  }
});

// ─── POST /products — Product erstellen (auth + OWNER/STAFF) ────

router.post('/', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = createProductSchema.parse(req.body);
    const user = (req as AuthenticatedRequest).user;
    const product = await productService.createProduct({
      ...data,
      createdByUserId: Number(user.sub),
    });
    res.status(201).json({ product });
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    if (handleProductError(err, res)) return;
    next(err);
  }
});

// ─── PATCH /products/:id — Product updaten (auth + OWNER/STAFF) ──

router.patch('/:id', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid id', 'BAD_REQUEST');
      return;
    }
    const data = updateProductSchema.parse(req.body);
    const user = (req as AuthenticatedRequest).user;
    const product = await productService.updateProduct(id, Number(user.sub), data);
    res.json({ product });
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    if (handleProductError(err, res)) return;
    next(err);
  }
});

// ─── DELETE /products/:id — Product soft-deleten ─────────────

router.delete('/:id', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid id', 'BAD_REQUEST');
      return;
    }
    const user = (req as AuthenticatedRequest).user;
    await productService.softDeleteProduct(id, Number(user.sub));
    res.json({ ok: true });
  } catch (err) {
    if (handleProductError(err, res)) return;
    next(err);
  }
});

export default router;
