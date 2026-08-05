/**
 * Municipal Routes (Welle 6 #6.5 + Welle 10 Digital Dorflife)
 *
 *   GET  /municipal/dashboard?region=   — KPIs + Charts (legacy)
 *   GET  /municipal/kpi                  — echte Pilot + Edge-Node KPIs
 *   GET  /municipal/pilot                — eigene Pilot-Region
 *   POST /municipal/pilot                — Pilot-Region anlegen (MUNICIPAL-User)
 *   PATCH /municipal/pilot/:id           — Pilot-Region updaten
 *   POST /municipal/pilot/:id/status     — Status-Transition
 *   DELETE /municipal/pilot/:id          — Soft-Delete
 *   GET  /municipal/edge-nodes           — Liste Edge-Nodes
 *   POST /municipal/edge-nodes           — Edge-Node registrieren
 *   PATCH /municipal/edge-nodes/:id      — Edge-Node updaten
 *   POST /municipal/edge-nodes/:id/heartbeat — Heartbeat
 *   POST /municipal/edge-nodes/:id/decommission — Außer Betrieb nehmen
 *   DELETE /municipal/edge-nodes/:id     — Soft-Delete
 *   GET  /municipal/edge-nodes/report    — 48h-Offline-Report
 *
 * Access: MUNICIPAL | ADMIN
 */
import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import { sendError, BadRequestError } from '../lib/error.js';
import { getMunicipalDashboard } from '../modules/municipal/municipalStatsService.js';
import {
  createPilotRegion,
  getPilotRegionForMuni,
  getPilotKpisForMuni,
  listPilotRegions,
  transitionPilotStatus,
  updatePilotRegion,
  softDeletePilotRegion,
} from '../modules/municipal/pilotService.js';
import {
  ensureMunicipalProfileForUser,
  getMunicipalProfileForUser,
  softDeleteMunicipalProfile,
  updateMunicipalProfile,
  validateZipCode,
  type UpdateMunicipalProfileInput,
} from '../modules/municipal/municipalProfileService.js';
import {
  createEdgeNode,
  decommissionEdgeNode,
  getEdgeNode,
  getOfflineReport,
  listEdgeNodes,
  recordHeartbeat,
  softDeleteEdgeNode,
  updateEdgeNode,
} from '../modules/municipal/edgeNodeService.js';
import { logAudit } from '../modules/admin/auditService.js';

export const municipalRouter: Router = Router();
municipalRouter.use(requireAuth(), requireRole(['MUNICIPAL', 'ADMIN']));

function clientIp(req: Request): string | null {
  const xf = req.headers['x-forwarded-for'];
  if (typeof xf === 'string') return xf.split(',')[0].trim();
  return req.ip ?? null;
}
function userAgent(req: Request): string | null {
  const ua = req.headers['user-agent'];
  return typeof ua === 'string' ? ua : null;
}
function currentUser(req: Request): { id: number; role: string; email?: string } {
  const u = (req as AuthenticatedRequest).user as unknown as {
    sub?: string | number;
    id?: number;
    role?: string;
    email?: string;
  };
  return {
    id: typeof u.id === 'number' ? u.id : Number(u.sub),
    role: u.role ?? 'CONSUMER',
    email: u.email,
  };
}

// ─── Legacy Dashboard (mock) ───────────────────────────────────────

municipalRouter.get('/dashboard', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = z
      .object({
        region: z.string().min(1).max(128).optional(),
      })
      .parse(req.query);
    const data = getMunicipalDashboard(query.region ?? 'Musterregion');
    res.json(data);
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    next(err);
  }
});

// ─── Municipal-Profile (eigene Daten) ─────────────────────────────

municipalRouter.get('/profile', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!currentUser(req)) throw new BadRequestError('No user');
    const profile = await getMunicipalProfileForUser(currentUser(req).id);
    if (!profile) {
      // Auto-create an empty profile so the form has something to bind to
      const created = await ensureMunicipalProfileForUser(currentUser(req).id);
      res.json({ profile: created });
      return;
    }
    res.json({ profile });
  } catch (err) {
    next(err);
  }
});

const municipalProfileSchema = z.object({
  municipality: z.string().min(2).max(128).optional(),
  municipalityCode: z.string().max(16).nullable().optional(),
  district: z.string().max(128).nullable().optional(),
  state: z.string().max(64).nullable().optional(),
  contactPerson: z.string().max(128).nullable().optional(),
  contactEmail: z.string().email().max(255).nullable().optional(),
  contactPhone: z.string().max(32).nullable().optional(),
  phoneOffice: z.string().max(32).nullable().optional(),
  department: z.string().max(128).nullable().optional(),
  serviceZipCodes: z.array(z.string()).nullable().optional(),
  serviceAreaGeo: z.record(z.string(), z.unknown()).nullable().optional(),
});

municipalRouter.patch('/profile', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = currentUser(req);
    if (!user) throw new BadRequestError('No user');
    const body = municipalProfileSchema.parse(req.body) as UpdateMunicipalProfileInput;
    if (body.serviceZipCodes) {
      const invalid = body.serviceZipCodes.filter((z) => !validateZipCode(z));
      if (invalid.length > 0) {
        sendError(
          res,
          400,
          `Invalid German ZIP code(s): ${invalid.join(', ')}`,
          'VALIDATION',
          { invalidZipCodes: invalid },
        );
        return;
      }
    }
    const profile = await updateMunicipalProfile(user.id, body, user.id);
    res.json({ profile });
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    next(err);
  }
});

municipalRouter.delete('/profile', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = currentUser(req);
    if (!user) throw new BadRequestError('No user');
    await softDeleteMunicipalProfile(user.id, user.id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// ─── KPI (echte Dorflife-Daten) ───────────────────────────────────

municipalRouter.get('/kpi', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!currentUser(req)) throw new BadRequestError('No user');
    const kpi = await getPilotKpisForMuni(currentUser(req).id);
    res.json({ kpi });
  } catch (err) {
    next(err);
  }
});

// ─── Pilot-Region ─────────────────────────────────────────────────

municipalRouter.get('/pilot', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!currentUser(req)) throw new BadRequestError('No user');
    if (currentUser(req).role === 'ADMIN') {
      const all = await listPilotRegions();
      res.json({ pilots: all });
      return;
    }
    const pilot = await getPilotRegionForMuni(currentUser(req).id);
    res.json({ pilot });
  } catch (err) {
    next(err);
  }
});

municipalRouter.post('/pilot', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!currentUser(req)) throw new BadRequestError('No user');
    const body = z
      .object({
        name: z.string().min(2).max(128),
        slug: z
          .string()
          .min(2)
          .max(64)
          .regex(/^[a-z0-9-]+$/, 'slug must be lowercase letters, digits, dashes only'),
        state: z.string().length(2).optional(),
        population: z.number().int().positive().optional(),
        areaKm2: z.number().positive().optional(),
        notes: z.string().max(2000).optional(),
        dataResidency: z.boolean().optional(),
        offlineGuaranteeHours: z.number().int().min(0).max(168).optional(),
        latitude: z.number().min(-90).max(90).optional(),
        longitude: z.number().min(-180).max(180).optional(),
      })
      .parse(req.body);

    const pilot = await createPilotRegion(
      { ...body, municipalUserId: currentUser(req).id },
      currentUser(req).id,
    );
    await logAudit({
      actorId: currentUser(req).id,
      action: 'pilot.create',
      targetType: 'pilot_region',
      targetId: pilot.id,
      ipAddress: clientIp(req),
      userAgent: userAgent(req),
      metadata: { name: body.name, slug: body.slug },
    });
    res.status(201).json({ pilot });
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    next(err);
  }
});

municipalRouter.patch('/pilot/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!currentUser(req)) throw new BadRequestError('No user');
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      sendError(res, 400, 'Invalid id', 'VALIDATION');
      return;
    }
    const body = z
      .object({
        name: z.string().min(2).max(128).optional(),
        state: z.string().length(2).optional(),
        population: z.number().int().positive().nullable().optional(),
        areaKm2: z.number().positive().nullable().optional(),
        notes: z.string().max(2000).nullable().optional(),
        dataResidency: z.boolean().optional(),
        offlineGuaranteeHours: z.number().int().min(0).max(168).optional(),
        latitude: z.number().min(-90).max(90).nullable().optional(),
        longitude: z.number().min(-180).max(180).nullable().optional(),
      })
      .parse(req.body);
    const pilot = await updatePilotRegion(id, body, currentUser(req).id);
    res.json({ pilot });
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    next(err);
  }
});

municipalRouter.post(
  '/pilot/:id/status',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!currentUser(req)) throw new BadRequestError('No user');
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        sendError(res, 400, 'Invalid id', 'VALIDATION');
        return;
      }
      const body = z
        .object({
          to: z.enum(['PENDING', 'APPROVED', 'ACTIVE', 'ARCHIVED']),
          reason: z.string().max(500).optional(), // Welle 11 #11-2: optional reason
        })
        .parse(req.body);
      const pilot = await transitionPilotStatus(id, body.to, currentUser(req).id, body.reason ?? null);
      res.json({ pilot });
    } catch (err) {
      if (err instanceof z.ZodError) {
        sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
        return;
      }
      next(err);
    }
  },
);

municipalRouter.delete(
  '/pilot/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!currentUser(req)) throw new BadRequestError('No user');
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        sendError(res, 400, 'Invalid id', 'VALIDATION');
        return;
      }
      await softDeletePilotRegion(id, currentUser(req).id);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  },
);

// ─── Edge-Nodes ───────────────────────────────────────────────────

const edgeNodeCreateSchema = z.object({
  pilotRegionId: z.number().int().positive(),
  name: z.string().min(2).max(128),
  nodeType: z.enum(['LEAF', 'CLUSTER_HEAD', 'MUNICIPAL']),
  hardwareId: z.string().max(128).optional(),
  ipAddress: z.string().max(64).optional(),
  macAddress: z.string().max(32).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  address: z.string().max(255).optional(),
  firmwareVersion: z.string().max(32).optional(),
  storageGb: z.number().int().positive().optional(),
  ramMb: z.number().int().positive().optional(),
  notes: z.string().max(2000).optional(),
});

municipalRouter.get('/edge-nodes', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = z
      .object({
        pilotRegionId: z.coerce.number().int().positive().optional(),
        nodeType: z.enum(['LEAF', 'CLUSTER_HEAD', 'MUNICIPAL']).optional(),
        isActive: z
          .union([z.literal('true'), z.literal('false')])
          .optional()
          .transform((v) => (v === undefined ? undefined : v === 'true')),
      })
      .parse(req.query);
    const nodes = await listEdgeNodes(query);
    res.json({ nodes });
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    next(err);
  }
});

municipalRouter.post('/edge-nodes', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!currentUser(req)) throw new BadRequestError('No user');
    const body = edgeNodeCreateSchema.parse(req.body);
    const node = await createEdgeNode(body, currentUser(req).id);
    res.status(201).json({ node });
  } catch (err) {
    if (err instanceof z.ZodError) {
      sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      return;
    }
    next(err);
  }
});

const edgeNodeUpdateSchema = z.object({
  name: z.string().min(2).max(128).optional(),
  hardwareId: z.string().max(128).nullable().optional(),
  ipAddress: z.string().max(64).nullable().optional(),
  macAddress: z.string().max(32).nullable().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  address: z.string().max(255).nullable().optional(),
  firmwareVersion: z.string().max(32).nullable().optional(),
  storageGb: z.number().int().positive().nullable().optional(),
  ramMb: z.number().int().positive().nullable().optional(),
  isActive: z.boolean().optional(),
  notes: z.string().max(2000).nullable().optional(),
});

municipalRouter.patch(
  '/edge-nodes/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!currentUser(req)) throw new BadRequestError('No user');
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        sendError(res, 400, 'Invalid id', 'VALIDATION');
        return;
      }
      const body = edgeNodeUpdateSchema.parse(req.body);
      const node = await updateEdgeNode(id, body, currentUser(req).id);
      res.json({ node });
    } catch (err) {
      if (err instanceof z.ZodError) {
        sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
      } else {
        next(err);
      }
    }
  },
);

municipalRouter.post(
  '/edge-nodes/:id/heartbeat',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        sendError(res, 400, 'Invalid id', 'VALIDATION');
        return;
      }
      const body = z
        .object({ status: z.enum(['OK', 'DEGRADED', 'OFFLINE']).optional() })
        .parse(req.body ?? {});
      const actorId = currentUser(req).id;
      const node = await recordHeartbeat(id, body.status ?? 'OK', actorId);
      res.json({ node });
    } catch (err) {
      if (err instanceof z.ZodError) {
        sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
        return;
      }
      next(err);
    }
  },
);

municipalRouter.post(
  '/edge-nodes/:id/decommission',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!currentUser(req)) throw new BadRequestError('No user');
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        sendError(res, 400, 'Invalid id', 'VALIDATION');
        return;
      }
      await decommissionEdgeNode(id, currentUser(req).id);
      const node = await getEdgeNode(id);
      res.json({ node });
    } catch (err) {
      next(err);
    }
  },
);

municipalRouter.delete(
  '/edge-nodes/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!currentUser(req)) throw new BadRequestError('No user');
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        sendError(res, 400, 'Invalid id', 'VALIDATION');
        return;
      }
      await softDeleteEdgeNode(id, currentUser(req).id);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  },
);

municipalRouter.get(
  '/edge-nodes/report',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!currentUser(req)) throw new BadRequestError('No user');
      const query = z
        .object({
          pilotRegionId: z.coerce.number().int().positive(),
          thresholdHours: z.coerce.number().int().min(1).max(168).optional(),
        })
        .parse(req.query);
      const report = await getOfflineReport(
        query.pilotRegionId,
        query.thresholdHours ?? 48,
      );
      res.json({ report });
    } catch (err) {
      if (err instanceof z.ZodError) {
        sendError(res, 400, 'Validation failed', 'VALIDATION', err.flatten());
        return;
      }
      next(err);
    }
  },
);
