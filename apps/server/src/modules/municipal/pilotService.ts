/**
 * Pilot-Region-Service (Welle 10 — Digital Dorflife)
 *
 * Verwaltet Pilot-Regionen (Kommune + Dorflife-Pilot-Programm).
 * Status-Workflow: PENDING → APPROVED → ACTIVE → ARCHIVED.
 */
import { and, desc, eq, isNull, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db/client.js';
import {
  pilotRegions,
  users,
  municipalProfiles,
  type PilotRegion,
  type PilotStatus,
} from '../../db/schema.js';
import { NotFoundError, BadRequestError } from '../../lib/error.js';
import { logger } from '../../lib/logger.js';
import { logAudit } from '../admin/auditService.js';

export interface CreatePilotRegionInput {
  municipalUserId: number;
  name: string;
  slug: string;
  state?: string;
  population?: number | null;
  areaKm2?: number | null;
  notes?: string | null;
  dataResidency?: boolean;
  offlineGuaranteeHours?: number;
  latitude?: number | null;
  longitude?: number | null;
}

export interface UpdatePilotRegionInput {
  name?: string;
  state?: string;
  population?: number | null;
  areaKm2?: number | null;
  notes?: string | null;
  dataResidency?: boolean;
  offlineGuaranteeHours?: number;
  latitude?: number | null;
  longitude?: number | null;
  [key: string]: unknown;
}

const SLUG_RE = /^[a-z0-9-]{2,64}$/;

function assertSlug(slug: string) {
  if (!SLUG_RE.test(slug)) {
    throw new BadRequestError(
      'slug must be 2-64 chars, lowercase letters, digits and dashes only',
    );
  }
}

export async function createPilotRegion(
  input: CreatePilotRegionInput,
  actorId: number,
): Promise<PilotRegion> {
  assertSlug(input.slug);

  // Verify the municipal user exists and has role MUNICIPAL or ADMIN
  const [muniUser] = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(and(eq(users.id, input.municipalUserId), isNull(users.deletedAt)))
    .limit(1);
  if (!muniUser) throw new NotFoundError(`User ${input.municipalUserId} not found`);
  if (muniUser.role !== 'MUNICIPAL' && muniUser.role !== 'ADMIN') {
    throw new BadRequestError(
      `User ${input.municipalUserId} is not a MUNICIPAL user (role=${muniUser.role})`,
    );
  }

  const [row] = await db
    .insert(pilotRegions)
    .values({
      municipalUserId: input.municipalUserId,
      name: input.name,
      slug: input.slug,
      state: input.state ?? 'BW',
      population: input.population ?? null,
      areaKm2: input.areaKm2 ?? null,
      notes: input.notes ?? null,
      dataResidency: input.dataResidency ?? true,
      offlineGuaranteeHours: input.offlineGuaranteeHours ?? 48,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
    })
    .returning();

  await logAudit({
    actorId,
    action: 'pilot.create',
    targetType: 'pilot_region',
    targetId: row.id,
    metadata: { name: input.name, slug: input.slug },
  });
  logger.info({ actorId, pilotId: row.id }, 'pilot region created');
  return row;
}

export async function listPilotRegions(filters: {
  status?: PilotStatus;
  municipalUserId?: number;
} = {}): Promise<PilotRegion[]> {
  const conditions: SQL[] = [isNull(pilotRegions.deletedAt)];
  if (filters.status) conditions.push(eq(pilotRegions.status, filters.status));
  if (filters.municipalUserId)
    conditions.push(eq(pilotRegions.municipalUserId, filters.municipalUserId));
  return db
    .select()
    .from(pilotRegions)
    .where(and(...conditions))
    .orderBy(desc(pilotRegions.createdAt));
}

export async function getPilotRegion(id: number): Promise<PilotRegion> {
  const [row] = await db
    .select()
    .from(pilotRegions)
    .where(and(eq(pilotRegions.id, id), isNull(pilotRegions.deletedAt)))
    .limit(1);
  if (!row) throw new NotFoundError(`Pilot region ${id} not found`);
  return row;
}

export async function getPilotRegionForMuni(
  municipalUserId: number,
): Promise<PilotRegion | null> {
  const [row] = await db
    .select()
    .from(pilotRegions)
    .where(
      and(
        eq(pilotRegions.municipalUserId, municipalUserId),
        isNull(pilotRegions.deletedAt),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function updatePilotRegion(
  id: number,
  input: UpdatePilotRegionInput,
  actorId: number,
): Promise<PilotRegion> {
  await getPilotRegion(id);
  const [row] = await db
    .update(pilotRegions)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(pilotRegions.id, id))
    .returning();

  await logAudit({
    actorId,
    action: 'pilot.update',
    targetType: 'pilot_region',
    targetId: id,
    metadata: input,
  });
  return row;
}

const TRANSITIONS: Record<PilotStatus, PilotStatus[]> = {
  PENDING: ['APPROVED', 'ARCHIVED'],
  APPROVED: ['ACTIVE', 'ARCHIVED'],
  ACTIVE: ['ARCHIVED'],
  ARCHIVED: [],
};

export async function transitionPilotStatus(
  id: number,
  to: PilotStatus,
  actorId: number,
  reason: string | null = null, // Welle 11 #11-2: optional reason (für ARCHIVED-Email)
): Promise<PilotRegion> {
  const current = await getPilotRegion(id);
  if (!TRANSITIONS[current.status].includes(to)) {
    throw new BadRequestError(
      `Cannot transition pilot region from ${current.status} to ${to}`,
    );
  }

  const updates: Partial<PilotRegion> = { status: to, updatedAt: new Date() };
  if (to === 'APPROVED') {
    updates.approvedAt = new Date();
    updates.approvedBy = actorId;
  }
  if (to === 'ACTIVE') {
    updates.goLiveAt = new Date();
  }

  const [row] = await db
    .update(pilotRegions)
    .set(updates)
    .where(eq(pilotRegions.id, id))
    .returning();

  await logAudit({
    actorId,
    action: 'pilot.status_change',
    targetType: 'pilot_region',
    targetId: id,
    metadata: { from: current.status, to, reason: reason ?? null },
  });
  logger.info({ actorId, pilotId: id, from: current.status, to, reason }, 'pilot status changed');

  // Welle 11 #11-2: Email-Trigger für ACTIVE + ARCHIVED (non-blocking)
  if (to === 'ACTIVE' || to === 'ARCHIVED') {
    try {
      const { emailService } = await import('../notifications/emailService.js');
      // Locale aus MunicipalProfile (TODO Welle 12+: User-Profile-Locale)
      // Default: 'de' für deutsche Pilot-Regionen
      await emailService.sendPilotStatusEmail(id, to, reason, 'de');
    } catch (err) {
      // Bereits im emailService geloggt; hier nur zusätzlich
      logger.error({ err, pilotId: id, to }, 'pilot status email trigger failed (non-blocking)');
    }
  }

  return row;
}

export async function softDeletePilotRegion(
  id: number,
  actorId: number,
): Promise<void> {
  await getPilotRegion(id);
  await db
    .update(pilotRegions)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(eq(pilotRegions.id, id));
  await logAudit({
    actorId,
    action: 'pilot.delete',
    targetType: 'pilot_region',
    targetId: id,
  });
}

/**
 * Ensure a MUNICIPAL user has a municipal profile + optionally create a
 * default pilot region. Used by the Dorflife onboarding flow.
 */
export async function ensureMunicipalProfileForUser(
  userId: number,
): Promise<void> {
  const [existing] = await db
    .select({ id: municipalProfiles.id })
    .from(municipalProfiles)
    .where(eq(municipalProfiles.userId, userId))
    .limit(1);
  if (existing) return;
  await db.insert(municipalProfiles).values({
    userId,
    municipality: 'Musterregion',
  });
}

/**
 * Pilot-Region KPI-Aggregation für das Municipal-Dashboard.
 */
export interface PilotKpi {
  pilotRegionId: number;
  pilotName: string;
  status: PilotStatus;
  edgeNodeCount: number;
  onlineEdgeNodeCount: number;
  lastHeartbeatAt: Date | null;
  dataResidency: boolean;
  offlineGuaranteeHours: number;
}

export async function getPilotKpisForMuni(
  municipalUserId: number,
): Promise<PilotKpi | null> {
  const pilot = await getPilotRegionForMuni(municipalUserId);
  if (!pilot) return null;

  const edgeNodesRows = await db.execute(sql<{
    total: number;
    online: number;
    last_heartbeat: Date | null;
  }>`
    SELECT
      count(*)::int AS total,
      count(*) FILTER (WHERE is_active AND last_heartbeat_status = 'OK'
                       AND last_heartbeat_at > now() - interval '48 hours')::int AS online,
      max(last_heartbeat_at) AS last_heartbeat
    FROM wirtschaft2.edge_nodes
    WHERE pilot_region_id = ${pilot.id} AND deleted_at IS NULL
  `);
  const stats = (edgeNodesRows.rows?.[0] ?? { total: 0, online: 0, last_heartbeat: null }) as {
    total: number;
    online: number;
    last_heartbeat: Date | null;
  };

  return {
    pilotRegionId: pilot.id,
    pilotName: pilot.name,
    status: pilot.status,
    edgeNodeCount: Number(stats.total),
    onlineEdgeNodeCount: Number(stats.online),
    lastHeartbeatAt: stats.last_heartbeat ?? null,
    dataResidency: pilot.dataResidency,
    offlineGuaranteeHours: pilot.offlineGuaranteeHours,
  };
}
