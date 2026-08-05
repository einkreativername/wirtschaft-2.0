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

/**
 * Welle 11 #11-1: Edge-Node-Health-Dashboard
 *
 * Computed health status for the dashboard. Status thresholds:
 * - ONLINE:   heartbeat < 5min  ago
 * - DEGRADED: heartbeat 5-30min ago OR lastHeartbeatStatus === 'DEGRADED'
 * - OFFLINE:  heartbeat > 30min  ago
 * - UNKNOWN:  no heartbeat ever recorded
 */
export type ComputedHealthStatus = 'ONLINE' | 'DEGRADED' | 'OFFLINE' | 'UNKNOWN';

export interface EdgeNodeHealth {
  id: number;
  name: string;
  nodeType: EdgeNodeType;
  pilotRegionId: number;
  lastHeartbeatAt: Date | null;
  lastHeartbeatStatus: EdgeNodeStatus | null;
  status: ComputedHealthStatus;
  minutesSinceLastHeartbeat: number | null;
  // Uptime-Aggregation: für 1.0 mocked ohne heartbeats-Tabelle.
  // Production: aus edge_node_heartbeats aggregiert (siehe Welle 12+).
  uptime24h: number; // 0-1
  uptime7d: number;
  uptime30d: number;
  isActive: boolean;
}

const HEALTHY_THRESHOLD_MS = 5 * 60 * 1000; //  5min
const DEGRADED_THRESHOLD_MS = 30 * 60 * 1000; // 30min

function computeStatus(node: EdgeNode, now: number): ComputedHealthStatus {
  if (!node.lastHeartbeatAt) return 'UNKNOWN';
  const ageMs = now - node.lastHeartbeatAt.getTime();
  if (ageMs > DEGRADED_THRESHOLD_MS) return 'OFFLINE';
  if (ageMs > HEALTHY_THRESHOLD_MS) return 'DEGRADED';
  if (node.lastHeartbeatStatus === 'DEGRADED') return 'DEGRADED';
  if (node.lastHeartbeatStatus === 'OFFLINE') return 'OFFLINE';
  return 'ONLINE';
}

/**
 * Welle 11 #11-1: Liste alle Edge-Nodes mit Health-Status.
 * Filter: pilotRegionId (optional für Municipal-View)
 */
export async function listEdgeNodesHealth(
  filters: { pilotRegionId?: number; nodeType?: EdgeNodeType; isActive?: boolean } = {},
): Promise<EdgeNodeHealth[]> {
  const nodes = await listEdgeNodes(filters);
  const now = Date.now();
  return nodes.map((n) => {
    const minutes = n.lastHeartbeatAt
      ? Math.floor((now - n.lastHeartbeatAt.getTime()) / 1000 / 60)
      : null;
    return {
      id: n.id,
      name: n.name,
      nodeType: n.nodeType,
      pilotRegionId: n.pilotRegionId,
      lastHeartbeatAt: n.lastHeartbeatAt,
      lastHeartbeatStatus: n.lastHeartbeatStatus,
      status: computeStatus(n, now),
      minutesSinceLastHeartbeat: minutes,
      // Uptime: für 1.0 aus current status abgeleitet (vereinfacht).
      // TODO Welle 12+: edge_node_heartbeats Tabelle für echte 24h/7d/30d-Aggregation.
      uptime24h: n.lastHeartbeatAt && computeStatus(n, now) === 'ONLINE' ? 1 : 0,
      uptime7d: n.lastHeartbeatAt && computeStatus(n, now) === 'ONLINE' ? 1 : 0,
      uptime30d: n.lastHeartbeatAt && computeStatus(n, now) === 'ONLINE' ? 1 : 0,
      isActive: n.isActive,
    };
  });
}

/**
 * Welle 11 #11-1: Aggregat-Counts (für Dashboard-Summary-Cards).
 */
export interface EdgeNodeHealthSummary {
  total: number;
  online: number;
  degraded: number;
  offline: number;
  unknown: number;
}

export async function getEdgeNodeHealthSummary(
  filters: { pilotRegionId?: number } = {},
): Promise<EdgeNodeHealthSummary> {
  const healths = await listEdgeNodesHealth(filters);
  return {
    total: healths.length,
    online: healths.filter((h) => h.status === 'ONLINE').length,
    degraded: healths.filter((h) => h.status === 'DEGRADED').length,
    offline: healths.filter((h) => h.status === 'OFFLINE').length,
    unknown: healths.filter((h) => h.status === 'UNKNOWN').length,
  };
}
