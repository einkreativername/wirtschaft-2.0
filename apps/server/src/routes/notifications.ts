/**
 * Notification-Routes (Welle 8 Plan 02)
 *
 * - GET    /notifications                    — Liste paginiert
 * - GET    /notifications/unread-count       — Nur Anzahl
 * - PATCH  /notifications/:id/read            — Eine als gelesen markieren
 * - POST   /notifications/mark-all-read       — Alle als gelesen markieren
 */
import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { notificationService } from '../modules/notifications/notificationService.js';
import { sendError } from '../lib/error.js';

export const notificationRouter: Router = Router();
const requireAuthMw = requireAuth();

notificationRouter.get('/notifications', requireAuthMw, async (req, res) => {
  try {
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 20)));
    const onlyUnread = req.query.unread === 'true';
    const items = await notificationService.listForUser(userId, { page, limit, onlyUnread });
    res.json({ items, page, limit });
  } catch (err) {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});

notificationRouter.get('/notifications/unread-count', requireAuthMw, async (req, res) => {
  try {
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const count = await notificationService.unreadCount(userId);
    res.json({ count });
  } catch (err) {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});

notificationRouter.patch('/notifications/:id/read', requireAuthMw, async (req, res) => {
  try {
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) return sendError(res, 400, 'Invalid id', 'BAD_REQUEST');
    const updated = await notificationService.markRead(userId, id);
    if (!updated) return sendError(res, 404, 'Notification not found', 'NOT_FOUND');
    res.json({ notification: updated });
  } catch (err) {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});

notificationRouter.post('/notifications/mark-all-read', requireAuthMw, async (req, res) => {
  try {
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const count = await notificationService.markAllRead(userId);
    res.json({ markedCount: count });
  } catch (err) {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});
