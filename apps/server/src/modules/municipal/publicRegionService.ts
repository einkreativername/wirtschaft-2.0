/**
 * Public Pilot-Region Service (Welle Branding #B.12)
 *
 * Stellt aggregierte 48h-Offline-Status-Daten für ACTIVE Pilot-Regionen
 * öffentlich (ohne Auth) bereit — als Trust-Signal für die Dorflife-Story.
 *
 * KEINE PII: nur öffentliche Daten (Name, State, Population, Edge-Node-Counts,
 * Heartbeat-Timestamps, Status). Keine Eigentümer, keine Koordinaten.
 */
import { and, eq, isNull, sql } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { edgeNodes, pilotRegions } from '../../db/schema.js';
import { NotFoundError } from '../../lib/error.js';

export type PublicRegionStatus = 'HEALTHY' | 'DEGRADED' | 'OFFLINE' | 'UNKNOWN';

export interface PublicRegionSummary {
  slug: string;
  name: string;
  state: string | null;
  population: number | null;
  offlineGuaranteeHours: number;
  edgeNodeCount: number;
  activeEdgeNodeCount: number;
  status: PublicRegionStatus;
  lastHeartbeatAt: string | null;
}

export interface PublicRegionDetail extends PublicRegionSummary {
  edgeNodes: PublicEdgeNodeSummary[];
}

export interface PublicEdgeNodeSummary {
  id: number;
  name: string;
  nodeType: 'LEAF' | 'CLUSTER_HEAD' | 'MUNICIPAL';
  status: PublicRegionStatus;
  minutesSinceLastHeartbeat: number | null;
}

// Schwellen für Region-Aggregation (gleich wie Edge-Node-Health):
//   HEALTHY:  letzter Heartbeat irgendeines Nodes < 30min  → "alles ok"
//   DEGRADED: letzter Heartbeat 30min-48h
//   OFFLINE:  > 48h (das ist die Pilot-Garantie-Schwelle)
//   UNKNOWN:  keine aktiven Edge-Nodes oder keine Heartbeats
const HEALTHY_MS = 5 * 60 * 1000;
const DEGRADED_MS = 30 * 60 * 1000;
const OFFLINE_MS = 48 * 60 * 60 * 1000;

export function computeNodeStatus(lastHeartbeatAt: Date | null): PublicRegionStatus {
  if (!lastHeartbeatAt) return 'UNKNOWN';
  const ageMs = Date.now() - lastHeartbeatAt.getTime();
  if (ageMs > OFFLINE_MS) return 'OFFLINE';
  if (ageMs > DEGRADED_MS) return 'DEGRADED';
  if (ageMs > HEALTHY_MS) return 'DEGRADED';
  return 'HEALTHY';
}

function computeRegionStatus(
  nodes: Array<{ lastHeartbeatAt: Date | null }>,
): PublicRegionStatus {
  if (nodes.length === 0) return 'UNKNOWN';
  const newest = Math.max(
    ...nodes.map((n) => (n.lastHeartbeatAt ? n.lastHeartbeatAt.getTime() : 0)),
  );
  if (newest === 0) return 'UNKNOWN';
  return computeNodeStatus(new Date(newest));
}

interface RegionRow {
  slug: string;
  name: string;
  state: string | null;
  population: string | number | null;
  offline_guarantee_hours: string | number;
  edge_node_count: string;
  active_edge_node_count: string;
  last_heartbeat_at: Date | null;
}

function toSummary(r: RegionRow): PublicRegionSummary {
  // pg-Driver returnt Timestamps als String (oder Date, je nach Treiber).
  // Wir normalisieren auf Date, damit computeNodeStatus einheitlich arbeitet.
  const lastHeartbeatDate: Date | null = r.last_heartbeat_at
    ? r.last_heartbeat_at instanceof Date
      ? r.last_heartbeat_at
      : new Date(r.last_heartbeat_at)
    : null;

  return {
    slug: r.slug,
    name: r.name,
    state: r.state,
    population: r.population == null ? null : Number(r.population),
    offlineGuaranteeHours: Number(r.offline_guarantee_hours),
    edgeNodeCount: Number(r.edge_node_count),
    activeEdgeNodeCount: Number(r.active_edge_node_count),
    status: lastHeartbeatDate ? computeNodeStatus(lastHeartbeatDate) : 'UNKNOWN',
    lastHeartbeatAt: lastHeartbeatDate ? lastHeartbeatDate.toISOString() : null,
  };
}

export async function listPublicRegions(): Promise<PublicRegionSummary[]> {
  // Raw-SQL für saubere Aggregation in einem Round-Trip.
  // Drizzle's QueryBuilder hat noch keinen direkten FILTER-WHERE-Support für COUNTs.
  const result = (await db.execute(sql`
    SELECT
      pr.slug,
      pr.name,
      pr.state,
      pr.population,
      pr.offline_guarantee_hours,
      COALESCE(COUNT(en.id), 0) AS edge_node_count,
      COALESCE(COUNT(en.id) FILTER (WHERE en.is_active = TRUE), 0) AS active_edge_node_count,
      MAX(en.last_heartbeat_at) AS last_heartbeat_at
    FROM pilot_regions pr
    LEFT JOIN edge_nodes en
      ON en.pilot_region_id = pr.id
      AND en.deleted_at IS NULL
    WHERE pr.status = 'ACTIVE'
      AND pr.deleted_at IS NULL
    GROUP BY pr.id, pr.slug, pr.name, pr.state, pr.population, pr.offline_guarantee_hours
    ORDER BY pr.name ASC
  `)) as unknown as { rows: RegionRow[] };

  const rows = result.rows ?? [];
  return rows.map(toSummary);
}

export async function getPublicRegionBySlug(slug: string): Promise<PublicRegionDetail> {
  const [region] = await db
    .select()
    .from(pilotRegions)
    .where(
      and(
        eq(pilotRegions.slug, slug),
        eq(pilotRegions.status, 'ACTIVE'),
        isNull(pilotRegions.deletedAt),
      ),
    )
    .limit(1);
  if (!region) throw new NotFoundError(`Region ${slug} not found or not active`);

  const nodes = await db
    .select({
      id: edgeNodes.id,
      name: edgeNodes.name,
      nodeType: edgeNodes.nodeType,
      isActive: edgeNodes.isActive,
      lastHeartbeatAt: edgeNodes.lastHeartbeatAt,
    })
    .from(edgeNodes)
    .where(and(eq(edgeNodes.pilotRegionId, region.id), isNull(edgeNodes.deletedAt)))
    .orderBy(edgeNodes.name);

  const summaries: PublicEdgeNodeSummary[] = nodes.map((n) => {
    const minutes = n.lastHeartbeatAt
      ? Math.floor((Date.now() - n.lastHeartbeatAt.getTime()) / 1000 / 60)
      : null;
    return {
      id: n.id,
      name: n.name,
      nodeType: n.nodeType,
      status: computeNodeStatus(n.lastHeartbeatAt),
      minutesSinceLastHeartbeat: minutes,
    };
  });

  const lastHeartbeatAt = nodes
    .map((n) => n.lastHeartbeatAt)
    .filter((d): d is Date => d !== null)
    .sort((a, b) => b.getTime() - a.getTime())[0] ?? null;

  return {
    slug: region.slug,
    name: region.name,
    state: region.state,
    population: region.population,
    offlineGuaranteeHours: region.offlineGuaranteeHours,
    edgeNodeCount: nodes.length,
    activeEdgeNodeCount: nodes.filter((n) => n.isActive).length,
    status: computeRegionStatus(nodes),
    lastHeartbeatAt: lastHeartbeatAt ? lastHeartbeatAt.toISOString() : null,
    edgeNodes: summaries,
  };
}
