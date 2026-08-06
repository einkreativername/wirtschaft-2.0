/**
 * Admin routes (Welle 6 Plan 01) — ADMIN role required
 *
 * Mounted at /admin in app.ts:
 * GET    /admin/stats
 * GET    /admin/activity
 * GET    /admin/users
 * GET    /admin/users/:id
 * PATCH  /admin/users/:id
 * POST   /admin/users/:id/status          (Welle 10 — User-Status-Workflow)
 * DELETE /admin/users/:id
 * POST   /admin/users/bulk-active
 * GET    /admin/audit-log                 (Welle 10 — Audit-Log)
 * GET    /admin/audit-log/export.csv      (Welle 11 #11-3 — DSGVO Art. 15)
 * GET    /admin/analytics/plausible       (Welle 11 #11-6 — Plausible Proxy)
 * GET    /admin/groups
 * PATCH  /admin/groups/:id/verify
 */
import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import { sendError, DomainError } from '../lib/error.js';
import {
  getPlatformStats,
  getRecentActivity,
  listUsers,
  getUserAdmin,
  updateUserAdmin,
  softDeleteUserAdmin,
  bulkSetActive,
  setUserStatus,
  listGroupsAdmin,
  setGroupVerified,
  listPendingVerifications,
  reviewGroupVerification,
  listProductsAdmin,
  setProductActive,
  softDeleteProductAdmin,
  listPickupLocationsAdmin,
  setPickupLocationActive,
} from '../modules/admin/adminService.js';

export const adminRouter: Router = Router();

// Auth only for this router (mounted at /admin) — does not intercept other paths
adminRouter.use(requireAuth(), requireRole('ADMIN'));

function handleDomainError(err: unknown, res: Response): boolean {
  if (err instanceof DomainError) {
    sendError(res, err.statusCode, err.message, err.code);
    return true;
  }
  if (err instanceof z.ZodError) {
    sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
    return true;
  }
  return false;
}

adminRouter.get('/stats', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const stats = await getPlatformStats();
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/activity', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : 10;
    const activity = await getRecentActivity(Number.isFinite(limit) ? limit : 10);
    res.json({ activity });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/users', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = z
      .object({
        q: z.string().optional(),
        role: z.enum(['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN']).optional(),
        isActive: z
          .enum(['true', 'false'])
          .optional()
          .transform((v) => (v === undefined ? undefined : v === 'true')),
        limit: z.coerce.number().int().min(1).max(100).optional(),
        offset: z.coerce.number().int().min(0).optional(),
        sortBy: z.enum(['createdAt', 'email', 'role']).optional(),
        sortDir: z.enum(['asc', 'desc']).optional(),
      })
      .parse(req.query);

    const result = await listUsers(query);
    res.json(result);
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

adminRouter.get('/users/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid user id', 'BAD_REQUEST');
      return;
    }
    const user = await getUserAdmin(id);
    res.json({ user });
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

adminRouter.patch('/users/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid user id', 'BAD_REQUEST');
      return;
    }
    const body = z
      .object({
        isActive: z.boolean().optional(),
        role: z.enum(['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN']).optional(),
        firstName: z.string().max(64).nullable().optional(),
        lastName: z.string().max(64).nullable().optional(),
        onboarded: z.boolean().optional(),
      })
      .parse(req.body);

    const actorId = Number((req as AuthenticatedRequest).user.sub);
    const user = await updateUserAdmin(id, body, actorId);
    res.json({ user });
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

adminRouter.delete('/users/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid user id', 'BAD_REQUEST');
      return;
    }
    const actorId = Number((req as AuthenticatedRequest).user.sub);
    await softDeleteUserAdmin(id, actorId);
    res.status(204).send();
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

adminRouter.post('/users/bulk-active', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = z
      .object({
        userIds: z.array(z.number().int().positive()).min(1).max(100),
        isActive: z.boolean(),
      })
      .parse(req.body);
    const actorId = Number((req as AuthenticatedRequest).user.sub);
    const updated = await bulkSetActive(body.userIds, body.isActive, actorId);
    res.json({ updated, isActive: body.isActive });
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

// Welle 10 — User-Status-Workflow (PENDING → ACTIVE → SUSPENDED → ARCHIVED)
adminRouter.post('/users/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid user id', 'BAD_REQUEST');
      return;
    }
    const body = z
      .object({
        to: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED', 'ARCHIVED']),
        reason: z.string().max(500).optional(),
      })
      .parse(req.body);
    const actorId = Number((req as AuthenticatedRequest).user.sub);
    const result = await setUserStatus(id, body, actorId);
    res.json(result);
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

// Welle 10 — Audit-Log für Nachvollziehbarkeit aller Admin-Aktionen
adminRouter.get('/audit-log', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = z
      .object({
        actorId: z.coerce.number().int().positive().optional(),
        action: z.string().max(64).optional(),
        targetType: z.string().max(64).optional(),
        targetId: z.string().max(64).optional(),
        since: z.coerce.date().optional(),
        until: z.coerce.date().optional(), // Welle 11 #11-3: dateRange
        limit: z.coerce.number().int().min(1).max(200).optional(),
        offset: z.coerce.number().int().min(0).optional(),
      })
      .parse(req.query);
    const { listAudit } = await import('../modules/admin/auditService.js');
    const result = await listAudit(query);
    res.json(result);
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    if (!handleDomainError(err, res)) next(err);
  }
});

// Welle 11 #11-3: Audit-Log CSV-Export (DSGVO Art. 15)
adminRouter.get('/audit-log/export.csv', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = z
      .object({
        actorId: z.coerce.number().int().positive().optional(),
        action: z.string().max(64).optional(),
        targetType: z.string().max(64).optional(),
        targetId: z.string().max(64).optional(),
        since: z.coerce.date().optional(),
        until: z.coerce.date().optional(),
      })
      .parse(req.query);
    const { listAuditForExport, auditEntriesToCsv } = await import('../modules/admin/auditService.js');
    const entries = await listAuditForExport(query);
    const csv = auditEntriesToCsv(entries);
    const filename = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    if (!handleDomainError(err, res)) next(err);
  }
});

// Welle 11 #11-6 — Plausible Analytics Proxy
adminRouter.get('/analytics/plausible', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = z
      .object({
        period: z.enum(['7d', '30d', 'day', 'month']).default('7d'),
        event: z.string().max(64).optional(),
      })
      .parse(req.query);
    const { getTopEvents } = await import('../modules/analytics/plausibleService.js');
    const result = await getTopEvents(query.period, query.event);
    res.json(result);
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    if (!handleDomainError(err, res)) next(err);
  }
});

adminRouter.get('/groups', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = z
      .object({
        verified: z
          .enum(['true', 'false'])
          .optional()
          .transform((v) => (v === undefined ? undefined : v === 'true')),
        limit: z.coerce.number().int().min(1).max(100).optional(),
        offset: z.coerce.number().int().min(0).optional(),
      })
      .parse(req.query);
    const result = await listGroupsAdmin(query);
    res.json(result);
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

adminRouter.patch('/groups/:id/verify', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid group id', 'BAD_REQUEST');
      return;
    }
    const body = z.object({ isVerified: z.boolean() }).parse(req.body);
    const adminId = Number((req as AuthenticatedRequest).user.sub);
    const group = await setGroupVerified(id, body.isVerified, adminId);
    res.json({ group });
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

// ─── Welle 6 Plan 02: Verification Queue + Product/Pickup Moderation ──

adminRouter.get('/verifications', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = z
      .object({
        limit: z.coerce.number().int().min(1).max(100).optional(),
        offset: z.coerce.number().int().min(0).optional(),
      })
      .parse(req.query);
    const result = await listPendingVerifications(query.limit, query.offset);
    res.json(result);
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

adminRouter.post(
  '/verifications/:id/review',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        sendError(res, 400, 'Invalid group id', 'BAD_REQUEST');
        return;
      }
      const body = z
        .object({
          decision: z.enum(['approve', 'reject']),
          notes: z.string().max(2000).optional(),
        })
        .parse(req.body);
      const adminId = Number((req as AuthenticatedRequest).user.sub);
      const group = await reviewGroupVerification(id, adminId, body.decision, body.notes);
      res.json({ group });
    } catch (err) {
      if (!handleDomainError(err, res)) next(err);
    }
  },
);

adminRouter.get('/products', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = z
      .object({
        q: z.string().optional(),
        isActive: z
          .enum(['true', 'false'])
          .optional()
          .transform((v) => (v === undefined ? undefined : v === 'true')),
        limit: z.coerce.number().int().min(1).max(100).optional(),
        offset: z.coerce.number().int().min(0).optional(),
      })
      .parse(req.query);
    const result = await listProductsAdmin(query);
    res.json(result);
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

adminRouter.patch('/products/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid product id', 'BAD_REQUEST');
      return;
    }
    const body = z.object({ isActive: z.boolean() }).parse(req.body);
    const product = await setProductActive(id, body.isActive);
    res.json({ product });
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

adminRouter.delete('/products/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid product id', 'BAD_REQUEST');
      return;
    }
    await softDeleteProductAdmin(id);
    res.status(204).send();
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

adminRouter.get('/pickup-locations', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = z
      .object({
        isActive: z
          .enum(['true', 'false'])
          .optional()
          .transform((v) => (v === undefined ? undefined : v === 'true')),
        limit: z.coerce.number().int().min(1).max(100).optional(),
        offset: z.coerce.number().int().min(0).optional(),
      })
      .parse(req.query);
    const result = await listPickupLocationsAdmin(query);
    res.json(result);
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

adminRouter.patch(
  '/pickup-locations/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        sendError(res, 400, 'Invalid pickup location id', 'BAD_REQUEST');
        return;
      }
      const body = z.object({ isActive: z.boolean() }).parse(req.body);
      const location = await setPickupLocationActive(id, body.isActive);
      res.json({ location });
    } catch (err) {
      if (!handleDomainError(err, res)) next(err);
    }
  },
);

// ─── Beta Signups (Welle 6 Plan 03) ───────────────────────────

adminRouter.get('/beta-signups', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { listBetaSignups } = await import('../modules/beta/betaSignupService.js');
    const query = z
      .object({
        status: z.enum(['PENDING', 'CONTACTED', 'CONVERTED', 'REJECTED']).optional(),
        q: z.string().optional(),
        limit: z.coerce.number().int().min(1).max(200).optional(),
        offset: z.coerce.number().int().min(0).optional(),
      })
      .parse(req.query);
    const result = await listBetaSignups(query);
    res.json(result);
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

adminRouter.patch(
  '/beta-signups/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { updateBetaSignupStatus } = await import('../modules/beta/betaSignupService.js');
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        sendError(res, 400, 'Invalid id', 'BAD_REQUEST');
        return;
      }
      const body = z
        .object({ status: z.enum(['PENDING', 'CONTACTED', 'CONVERTED', 'REJECTED']) })
        .parse(req.body);
      const signup = await updateBetaSignupStatus(id, body.status);
      res.json({ signup });
    } catch (err) {
      if (!handleDomainError(err, res)) next(err);
    }
  },
);

// ─── Platform Settings (Welle 6 Plan 03) ──────────────────────

adminRouter.get('/settings', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const { getAllSettings } = await import('../modules/admin/settingsService.js');
    res.json(await getAllSettings());
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

adminRouter.patch('/settings', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { updateSettings } = await import('../modules/admin/settingsService.js');
    const body = z
      .object({
        maintenanceMode: z.boolean().optional(),
        betaSignupActive: z.boolean().optional(),
        defaultProducerRadiusKm: z.number().min(1).max(500).optional(),
        welcomeMessage: z.string().max(500).optional(),
      })
      .parse(req.body);
    const settings = await updateSettings(body);
    res.json(settings);
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

// ─── Media Library (Welle 6 Plan 03) ─────────────────────────

adminRouter.get('/media', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { listMedia } = await import('../modules/admin/mediaService.js');
    const query = z
      .object({
        bucket: z.string().optional(),
        limit: z.coerce.number().int().min(1).max(100).optional(),
        offset: z.coerce.number().int().min(0).optional(),
      })
      .parse(req.query);
    res.json(await listMedia(query));
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

adminRouter.post('/media', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { createMediaFromBase64 } = await import('../modules/admin/mediaService.js');
    const body = z
      .object({
        filename: z.string().min(1).max(255),
        dataBase64: z.string().min(1),
        bucket: z.string().max(64).optional(),
      })
      .parse(req.body);
    const ownerId = Number((req as AuthenticatedRequest).user.sub);
    const media = await createMediaFromBase64({
      ...body,
      ownerId: Number.isFinite(ownerId) ? ownerId : undefined,
    });
    res.status(201).json({ media });
  } catch (err) {
    if (err && typeof err === 'object' && 'code' in err && 'message' in err) {
      // UploadValidationError
      const u = err as { message: string; code: string };
      if (u.code === 'EMPTY_FILE' || u.code === 'FILE_TOO_LARGE' || u.code === 'UNSUPPORTED_MIME') {
        sendError(res, 400, u.message, 'BAD_REQUEST', { code: u.code });
        return;
      }
    }
    if (!handleDomainError(err, res)) next(err);
  }
});

adminRouter.get('/media/:id/file', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { readMediaFile } = await import('../modules/admin/mediaService.js');
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid id', 'BAD_REQUEST');
      return;
    }
    const file = await readMediaFile(id);
    res.setHeader('Content-Type', file.mime);
    res.setHeader('Content-Disposition', `inline; filename="${file.filename}"`);
    res.send(file.buffer);
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});

adminRouter.delete('/media/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { softDeleteMedia } = await import('../modules/admin/mediaService.js');
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      sendError(res, 400, 'Invalid id', 'BAD_REQUEST');
      return;
    }
    await softDeleteMedia(id);
    res.status(204).send();
  } catch (err) {
    if (!handleDomainError(err, res)) next(err);
  }
});
