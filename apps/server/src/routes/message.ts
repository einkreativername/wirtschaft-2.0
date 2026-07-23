import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { messageService, MessageNotFoundError, ThreadAccessError } from '../modules/messages/messageService.js';
import { sendError } from '../lib/error.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';

const router: Router = Router();
router.use(requireAuth());

// ─── GET /messages/threads — Eigene Threads auflisten ─────────

router.get('/threads', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const threads = await messageService.listThreads(userId);
    res.json({ threads });
  } catch (err) {
    next(err);
  }
});

// ─── GET /messages/threads/:id/messages — Messages eines Threads ──

router.get('/threads/:id/messages', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const threadId = Number(req.params.id);
    if (!Number.isFinite(threadId)) {
      sendError(res, 400, 'Invalid thread id', 'BAD_REQUEST');
      return;
    }
    const messages = await messageService.listMessages(threadId, userId);
    res.json({ messages });
  } catch (err) {
    if (err instanceof MessageNotFoundError) {
      sendError(res, 404, err.message, err.code as "MESSAGE_NOT_FOUND" | "THREAD_NOT_FOUND");
      return;
    }
    if (err instanceof ThreadAccessError) {
      sendError(res, 403, err.message, err.code as "THREAD_ACCESS_DENIED" | "MESSAGE_NOT_OWNER");
      return;
    }
    next(err);
  }
});

// ─── POST /messages — Message senden ───────────────────────

const sendMessageSchema = z.object({
  recipientId: z.number().int().positive(),
  body: z.string().min(1).max(10_000),
  subject: z.string().max(200).optional(),
});

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const { recipientId, body, subject } = sendMessageSchema.parse(req.body);
    const message = await messageService.sendMessage(userId, recipientId, body, subject);
    res.status(201).json({ message });
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    next(err);
  }
});

// ─── POST /messages/threads/:id/read — Thread als gelesen markieren ──

router.post('/threads/:id/read', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const threadId = Number(req.params.id);
    if (!Number.isFinite(threadId)) {
      sendError(res, 400, 'Invalid thread id', 'BAD_REQUEST');
      return;
    }
    const marked = await messageService.markThreadRead(threadId, userId);
    res.json({ marked });
  } catch (err) {
    if (err instanceof MessageNotFoundError) {
      sendError(res, 404, err.message, err.code as "MESSAGE_NOT_FOUND" | "THREAD_NOT_FOUND");
      return;
    }
    if (err instanceof ThreadAccessError) {
      sendError(res, 403, err.message, err.code as "THREAD_ACCESS_DENIED" | "MESSAGE_NOT_OWNER");
      return;
    }
    next(err);
  }
});

// ─── DELETE /messages/:id — Message soft-deleten ─────────────

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = Number((req as AuthenticatedRequest).user.sub);
    const messageId = Number(req.params.id);
    if (!Number.isFinite(messageId)) {
      sendError(res, 400, 'Invalid message id', 'BAD_REQUEST');
      return;
    }
    await messageService.softDeleteMessage(messageId, userId);
    res.json({ ok: true });
  } catch (err) {
    if (err instanceof MessageNotFoundError) {
      sendError(res, 404, err.message, err.code as "MESSAGE_NOT_FOUND" | "THREAD_NOT_FOUND");
      return;
    }
    if (err instanceof ThreadAccessError) {
      sendError(res, 403, err.message, err.code as "THREAD_ACCESS_DENIED" | "MESSAGE_NOT_OWNER");
      return;
    }
    next(err);
  }
});

export default router;
