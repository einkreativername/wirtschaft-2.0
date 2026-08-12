/**
 * Edge-Node-Routes (Welle 11 #11-1)
 *
 * Admin und Municipal haben unterschiedliche Scopes:
 * - Admin: alle Edge-Nodes, optional pilotRegionId-Filter
 * - Municipal: nur Edge-Nodes der eigenen Pilot-Region
 *
 * Mounted at /admin/edge-nodes und /municipal/edge-nodes in app.ts.
 *
 * - GET    /admin/edge-nodes                       — Liste mit Health-Status (ADMIN)
 * - GET    /admin/edge-nodes/summary                — Aggregat-Counts (ADMIN)
 * - POST   /admin/edge-nodes/:id/heartbeat          — Manueller Heartbeat (ADMIN)
 * - GET    /municipal/edge-nodes                   — Eigene Pilot-Region (MUNICIPAL/ADMIN)
 */
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import {
  listEdgeNodesHealth,
  getEdgeNodeHealthSummary,
  recordHeartbeat,
  getEdgeNode,
} from '../modules/municipal/edgeNodeService.js';
import { getPilotRegionForMuni } from '../modules/municipal/pilotService.js';
import { sendError, NotFoundError, BadRequestError } from '../lib/error.js';

export const edgeNodesAdminRouter: Router = Router();
const requireAuthMw = requireAuth();

const healthQuerySchema = z.object({
  pilotRegionId: z.coerce.number().int().positive().optional(),
  nodeType: z.enum(['LEAF', 'CLUSTER_HEAD', 'MUNICIPAL']).optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

edgeNodesAdminRouter.get('/admin/edge-nodes', requireAuthMw, async (req, res) => {
  try {
    const parsed = healthQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(res, 400, 'Invalid query', 'VALIDATION', parsed.error.issues);
    }
    const items = await listEdgeNodesHealth(parsed.data);
    res.json({ items });
  } catch (err) {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});

edgeNodesAdminRouter.get('/admin/edge-nodes/summary', requireAuthMw, async (req, res) => {
  try {
    const pilotRegionId =
      typeof req.query.pilotRegionId === 'string' ? Number(req.query.pilotRegionId) : undefined;
    const summary = await getEdgeNodeHealthSummary(
      pilotRegionId && Number.isFinite(pilotRegionId) ? { pilotRegionId } : {},
    );
    res.json(summary);
  } catch (err) {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});

edgeNodesAdminRouter.post(
  '/admin/edge-nodes/:id/heartbeat',
  requireAuthMw,
  async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id) || id <= 0) {
        return sendError(res, 400, 'Invalid id', 'BAD_REQUEST');
      }
      await getEdgeNode(id); // 404-Check
      const updated = await recordHeartbeat(id, 'OK', authReq.user?.sub ? Number(authReq.user.sub) : undefined);
      res.json({ node: updated });
    } catch (err) {
      if (err instanceof NotFoundError) return sendError(res, 404, err.message, 'NOT_FOUND');
      if (err instanceof BadRequestError) return sendError(res, 400, err.message, 'BAD_REQUEST');
      sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
    }
  },
);

// Municipal-View: nur eigene Pilot-Region (MUNICIPAL + ADMIN; Welle 12 #W12-4 Fix)
export const edgeNodesMunicipalRouter: Router = Router();
edgeNodesMunicipalRouter.get(
  '/municipal/edge-nodes',
  requireAuthMw,
  requireRole(['MUNICIPAL', 'ADMIN']),
  async (req, res) => {
  const authReq = req as AuthenticatedRequest;
  try {
    const userId = Number(authReq.user.sub);
    const pilotRegion = await getPilotRegionForMuni(userId);
    if (!pilotRegion) {
      return res.json({ items: [], summary: { total: 0, online: 0, degraded: 0, offline: 0, unknown: 0 } });
    }
    const items = await listEdgeNodesHealth({ pilotRegionId: pilotRegion.id });
    const summary = await getEdgeNodeHealthSummary({ pilotRegionId: pilotRegion.id });
    res.json({ items, summary });
  } catch (err) {
    sendError(res, 500, 'Internal error', 'INTERNAL_ERROR');
  }
});
