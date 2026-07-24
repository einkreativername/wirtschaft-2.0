/**
 * Push subscription routes (Welle 4 Plan 05)
 * POST /push/subscribe | unsubscribe
 * GET  /push/status
 * PATCH /push/toggle
 */
import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { sendError } from '../lib/error.js';
import {
  subscribePush,
  unsubscribePush,
  listPushStatus,
  togglePush,
} from '../modules/notifications/pushService.js';

export const pushRouter: Router = Router();

const subscribeSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
  userAgent: z.string().optional(),
  language: z.string().max(8).optional(),
});

pushRouter.post(
  '/push/subscribe',
  requireAuth(),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = Number((req as AuthenticatedRequest).user.sub);
      const body = subscribeSchema.parse(req.body);
      const row = await subscribePush({
        userId,
        endpoint: body.endpoint,
        p256dh: body.keys.p256dh,
        auth: body.keys.auth,
        userAgent: body.userAgent,
        language: body.language,
      });
      res.status(201).json({ subscribed: true, id: row.id });
    } catch (err) {
      if (err instanceof z.ZodError) {
        sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
        return;
      }
      next(err);
    }
  },
);

pushRouter.post(
  '/push/unsubscribe',
  requireAuth(),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = Number((req as AuthenticatedRequest).user.sub);
      const { endpoint } = z.object({ endpoint: z.string().url() }).parse(req.body);
      const removed = await unsubscribePush(userId, endpoint);
      res.json({ unsubscribed: removed });
    } catch (err) {
      if (err instanceof z.ZodError) {
        sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
        return;
      }
      next(err);
    }
  },
);

pushRouter.get(
  '/push/status',
  requireAuth(),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = Number((req as AuthenticatedRequest).user.sub);
      const status = await listPushStatus(userId);
      res.json(status);
    } catch (err) {
      next(err);
    }
  },
);

pushRouter.patch(
  '/push/toggle',
  requireAuth(),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = Number((req as AuthenticatedRequest).user.sub);
      const { enabled } = z.object({ enabled: z.boolean() }).parse(req.body);
      const result = await togglePush(userId, enabled);
      res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) {
        sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
        return;
      }
      next(err);
    }
  },
);
