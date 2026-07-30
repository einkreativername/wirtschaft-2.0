import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { sendError } from '../lib/error.js';
import { userService } from '../modules/user/userService.js';
import { UserNotFoundError, ProfileNotFoundError } from '../modules/user/errors.js';

const router: Router = Router();

const updateUserSchema = z.object({
  firstName: z.string().min(1).max(64).optional(),
  lastName: z.string().min(1).max(64).optional(),
  image: z.string().url().max(500).optional(),
  bio: z.string().max(500).optional(),
  language: z.enum(['de', 'en']).optional(),
  // Welle 10: Dorflife-Aura-Privacy-Settings
  dorflifeAuraEnabled: z.boolean().optional(),
  dorflifeAuraVisibility: z.enum(['OPT_IN', 'PUBLIC', 'PRIVATE']).optional(),
  dorflifeEmployeeId: z.string().max(64).nullable().optional(),
});

function userErrorToResponse(err: unknown, res: Response): boolean {
  if (err instanceof UserNotFoundError) {
    sendError(res, 404, err.message, 'NOT_FOUND');
    return true;
  }
  if (err instanceof ProfileNotFoundError) {
    sendError(res, 404, err.message, 'NOT_FOUND');
    return true;
  }
  return false;
}

// GET /users/me — eigenes Profil (auth required, eigenes user)
router.get('/me', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthenticatedRequest).user;
    const userId = Number(user.sub);
    const u = await userService.getById(userId, userId, user.role);
    res.json({ user: u });
  } catch (err) {
    if (userErrorToResponse(err, res)) return;
    next(err);
  }
});

// PATCH /users/me — eigenes Profil updaten
router.patch('/me', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthenticatedRequest).user;
    const userId = Number(user.sub);
    const data = updateUserSchema.parse(req.body);
    const u = await userService.update(userId, userId, user.role, data);
    res.json({ user: u });
  } catch (err) {
    if (userErrorToResponse(err, res)) return;
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    next(err);
  }
});

// GET /users/:id — anderer User (nur Admin, IDOR-protected)
router.get('/:id', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthenticatedRequest).user;
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid id', 'BAD_REQUEST');
      return;
    }
    const u = await userService.getById(id, Number(user.sub), user.role);
    res.json({ user: u });
  } catch (err) {
    if (userErrorToResponse(err, res)) return;
    next(err);
  }
});

// GET /users/:id/producer — Producer-Profile
router.get('/:id/producer', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthenticatedRequest).user;
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid id', 'BAD_REQUEST');
      return;
    }
    const profile = await userService.getProducerProfile(id, Number(user.sub), user.role);
    res.json({ profile });
  } catch (err) {
    if (userErrorToResponse(err, res)) return;
    next(err);
  }
});

// GET /users/:id/consumer — Consumer-Profile
router.get('/:id/consumer', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthenticatedRequest).user;
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid id', 'BAD_REQUEST');
      return;
    }
    const profile = await userService.getConsumerProfile(id, Number(user.sub), user.role);
    res.json({ profile });
  } catch (err) {
    if (userErrorToResponse(err, res)) return;
    next(err);
  }
});

// GET /users/:id/municipal — Municipal-Profile
router.get('/:id/municipal', requireAuth(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthenticatedRequest).user;
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid id', 'BAD_REQUEST');
      return;
    }
    const profile = await userService.getMunicipalProfile(id, Number(user.sub), user.role);
    res.json({ profile });
  } catch (err) {
    if (userErrorToResponse(err, res)) return;
    next(err);
  }
});

export default router;
