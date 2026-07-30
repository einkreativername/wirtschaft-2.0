/**
 * Edge-Node-Service (Welle 10 — Digital Dorflife)
 *
 * Verwaltet die Edge-Cloud-Server im Dorf.
 * 3 Typen: LEAF (Straßenlaterne), CLUSTER_HEAD (Hofladen), MUNICIPAL (Rathaus).
 * 48h Offline-Garantie via Heartbeat-System.
 */
import { and, desc, eq, gte, isNull, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db/client.js';
import {
  edgeNodes,
  EDGE_NODE_TYPES,
  type EdgeNode,
  type EdgeNodeType,
  type EdgeNodeStatus,
} from '../../db/schema.js';
import { NotFoundError, BadRequestError } from '../../lib/error.js';
import { logger } from '../../lib/logger.js';
import { logAudit } from '../admin/auditService.js';

export interface CreateEdgeNodeInput {
  pilotRegionId: number;
  name: string;
  nodeType: EdgeNodeType;
  hardwareId?: string | null;
  ipAddress?: string | null;
  macAddress?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
  firmwareVersion?: string | null;
  storageGb?: number | null;
  ramMb?: number | null;
  notes?: string | null;
}

export interface UpdateEdgeNodeInput {
  name?: string;
  hardwareId?: string | null;
  ipAddress?: string | null;
  macAddress?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
  firmwareVersion?: string | null;
  storageGb?: number | null;
  ramMb?: number | null;
  isActive?: boolean;
  notes?: string | null;
  [key: string]: unknown;
}

function assertNodeType(t: string) {
  if (!EDGE_NODE_TYPES.includes(t as EdgeNodeType)) {
    throw new BadRequestError(
      `nodeType must be one of ${EDGE_NODE_TYPES.join(', ')}, got "${t}"`,
    );
  }
}

export async function createEdgeNode(
  input: CreateEdgeNodeInput,
  actorId: number,
): Promise<EdgeNode> {
  assertNodeType(input.nodeType);
  const [row] = await db
    .insert(edgeNodes)
    .values({
      pilotRegionId: input.pilotRegionId,
      name: input.name,
      nodeType: input.nodeType,
      hardwareId: input.hardwareId ?? null,
      ipAddress: input.ipAddress ?? null,
      macAddress: input.macAddress ?? null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      address: input.address ?? null,
      firmwareVersion: input.firmwareVersion ?? null,
      storageGb: input.storageGb ?? null,
      ramMb: input.ramMb ?? null,
      notes: input.notes ?? null,
    })
    .returning();
  if (!row) throw new Error('failed to create edge node');

  await logAudit({
    actorId,
    action: 'edge_node.create',
    targetType: 'edge_node',
    targetId: row.id,
    metadata: { name: input.name, nodeType: input.nodeType, pilotRegionId: input.pilotRegionId },
  });
  logger.info({ actorId, nodeId: row.id }, 'edge node created');
  return row;
}

export async function listEdgeNodes(filters: {
  pilotRegionId?: number;
  nodeType?: EdgeNodeType;
  isActive?: boolean;
} = {}): Promise<EdgeNode[]> {
  const conditions: SQL[] = [isNull(edgeNodes.deletedAt)];
  if (filters.pilotRegionId)
    conditions.push(eq(edgeNodes.pilotRegionId, filters.pilotRegionId));
  if (filters.nodeType) conditions.push(eq(edgeNodes.nodeType, filters.nodeType));
  if (filters.isActive !== undefined)
    conditions.push(eq(edgeNodes.isActive, filters.isActive));
  return db
    .select()
    .from(edgeNodes)
    .where(and(...conditions))
    .orderBy(desc(edgeNodes.createdAt));
}

export async function getEdgeNode(id: number): Promise<EdgeNode> {
  const [row] = await db
    .select()
    .from(edgeNodes)
    .where(and(eq(edgeNodes.id, id), isNull(edgeNodes.deletedAt)))
    .limit(1);
  if (!row) throw new NotFoundError(`Edge node ${id} not found`);
  return row;
}

export async function updateEdgeNode(
  id: number,
  input: UpdateEdgeNodeInput,
  actorId: number,
): Promise<EdgeNode> {
  await getEdgeNode(id);
  const [row] = await db
    .update(edgeNodes)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(edgeNodes.id, id))
    .returning();
  if (!row) throw new NotFoundError(`Edge node ${id} not found`);

  await logAudit({
    actorId,
    action: 'edge_node.update',
    targetType: 'edge_node',
    targetId: id,
    metadata: input,
  });
  return row;
}

export async function decommissionEdgeNode(
  id: number,
  actorId: number,
): Promise<void> {
  const node = await getEdgeNode(id);
  await db
    .update(edgeNodes)
    .set({
      isActive: false,
      decommissionedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(edgeNodes.id, id));
  await logAudit({
    actorId,
    action: 'edge_node.decommission',
    targetType: 'edge_node',
    targetId: id,
    metadata: { name: node.name },
  });
}

export async function softDeleteEdgeNode(
  id: number,
  actorId: number,
): Promise<void> {
  await getEdgeNode(id);
  await db
    .update(edgeNodes)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(eq(edgeNodes.id, id));
  await logAudit({
    actorId,
    action: 'edge_node.delete',
    targetType: 'edge_node',
    targetId: id,
  });
}

/**
 * Heartbeat: vom Edge-Node periodisch aufgerufen. Markiert ihn als online.
 * Wird auch vom 48h-Offline-Test genutzt.
 */
export async function recordHeartbeat(
  id: number,
  status: EdgeNodeStatus = 'OK',
  actorId?: number,
): Promise<EdgeNode> {
  const [row] = await db
    .update(edgeNodes)
    .set({
      lastHeartbeatAt: new Date(),
      lastHeartbeatStatus: status,
      isActive: status !== 'OFFLINE',
      updatedAt: new Date(),
    })
    .where(and(eq(edgeNodes.id, id), isNull(edgeNodes.deletedAt)))
    .returning();
  if (!row) throw new NotFoundError(`Edge node ${id} not found`);

  if (actorId) {
    await logAudit({
      actorId,
      action: 'edge_node.heartbeat',
      targetType: 'edge_node',
      targetId: id,
      metadata: { status },
    });
  }
  return row;
}

/**
 * 48h-Offline-Garantie: Liste Edge-Nodes, deren letzter Heartbeat älter als
 * 48 Stunden ist. Diese sollten offline sein.
 */
export interface OfflineNodeReport {
  offlineNodes: (EdgeNode & { hoursSinceHeartbeat: number | null })[];
  total: number;
  online: number;
  degraded: number;
  offline: number;
  unknown: number;
}

export async function getOfflineReport(
  pilotRegionId: number,
  thresholdHours = 48,
): Promise<OfflineNodeReport> {
  const all = await listEdgeNodes({ pilotRegionId });
  const now = Date.now();
  const offlineNodes: OfflineNodeReport['offlineNodes'] = [];
  let online = 0;
  let degraded = 0;
  let offline = 0;
  let unknown = 0;
  for (const n of all) {
    if (!n.lastHeartbeatAt) {
      unknown++;
      offlineNodes.push({ ...n, hoursSinceHeartbeat: null });
      continue;
    }
    const hours = (now - n.lastHeartbeatAt.getTime()) / 1000 / 3600;
    if (hours > thresholdHours) {
      offline++;
      offlineNodes.push({ ...n, hoursSinceHeartbeat: Math.round(hours) });
    } else if (n.lastHeartbeatStatus === 'DEGRADED') {
      degraded++;
    } else if (n.lastHeartbeatStatus === 'OK') {
      online++;
    } else {
      unknown++;
    }
  }
  return {
    offlineNodes: offlineNodes.sort(
      (a, b) => (b.hoursSinceHeartbeat ?? 0) - (a.hoursSinceHeartbeat ?? 0),
    ),
    total: all.length,
    online,
    degraded,
    offline,
    unknown,
  };
}

/**
 * Set status to OFFLINE for nodes that haven't sent a heartbeat within the
 * threshold. Idempotent. Returns the number of nodes that transitioned.
 */
export async function markStaleNodesOffline(
  thresholdHours = 48,
): Promise<number> {
  const cutoff = new Date(Date.now() - thresholdHours * 3600 * 1000);
  const result = await db
    .update(edgeNodes)
    .set({
      lastHeartbeatStatus: 'OFFLINE',
      isActive: false,
      updatedAt: new Date(),
    })
    .where(
      and(
        isNull(edgeNodes.deletedAt),
        eq(edgeNodes.isActive, true),
        sql`${edgeNodes.lastHeartbeatAt} < ${cutoff}`,
      ),
    )
    .returning({ id: edgeNodes.id });
  return result.length;
}

// Re-export for convenience
export { gte };
