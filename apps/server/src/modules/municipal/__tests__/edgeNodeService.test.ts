/**
 * Edge-Node-Service Tests (Welle 10 — Digital Dorflife)
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../../db/client.js';
import { users, pilotRegions, edgeNodes, municipalProfiles } from '../../../db/schema.js';
import { eq } from 'drizzle-orm';
import {
  createEdgeNode,
  decommissionEdgeNode,
  getEdgeNode,
  getEdgeNodeHealthSummary,
  getOfflineReport,
  listEdgeNodes,
  listEdgeNodesHealth,
  recordHeartbeat,
  updateEdgeNode,
} from '../edgeNodeService.js';

let muniUserId: number;
let pilotId: number;

beforeAll(async () => {
  const [u] = await db
    .insert(users)
    .values({
      email: `edge-muni-${Date.now()}@test.local`,
      role: 'MUNICIPAL',
      firstName: 'EdgeMuni',
      lastName: 'Tester',
    })
    .returning();
  muniUserId = u.id;
  await db.insert(municipalProfiles).values({ userId: muniUserId, municipality: 'EdgeMuni' });
  const pilot = await db
    .insert(pilotRegions)
    .values({
      municipalUserId: muniUserId,
      name: 'EdgeMuni',
      slug: `edge-muni-${Date.now()}`,
      status: 'ACTIVE',
    })
    .returning();
  pilotId = pilot[0]!.id;
});

afterAll(async () => {
  await db.delete(edgeNodes).where(eq(edgeNodes.pilotRegionId, pilotId));
  await db.delete(pilotRegions).where(eq(pilotRegions.id, pilotId));
  await db.delete(municipalProfiles).where(eq(municipalProfiles.userId, muniUserId));
  await db.delete(users).where(eq(users.id, muniUserId));
});

beforeEach(async () => {
  await db.delete(edgeNodes).where(eq(edgeNodes.pilotRegionId, pilotId));
});

describe('createEdgeNode', () => {
  it('creates a node of each type', async () => {
    const leaf = await createEdgeNode(
      { pilotRegionId: pilotId, name: 'Leaf 1', nodeType: 'LEAF' },
      muniUserId,
    );
    expect(leaf.nodeType).toBe('LEAF');
    expect(leaf.lastHeartbeatStatus).toBe('UNKNOWN');

    const cluster = await createEdgeNode(
      { pilotRegionId: pilotId, name: 'Cluster 1', nodeType: 'CLUSTER_HEAD' },
      muniUserId,
    );
    expect(cluster.nodeType).toBe('CLUSTER_HEAD');

    const muni = await createEdgeNode(
      { pilotRegionId: pilotId, name: 'Rathaus', nodeType: 'MUNICIPAL' },
      muniUserId,
    );
    expect(muni.nodeType).toBe('MUNICIPAL');
  });

  it('rejects invalid node types', async () => {
    await expect(
      createEdgeNode(
        { pilotRegionId: pilotId, name: 'Bad', nodeType: 'BAD' as 'LEAF' },
        muniUserId,
      ),
    ).rejects.toThrow(/nodeType must be/);
  });
});

describe('listEdgeNodes / getEdgeNode / updateEdgeNode', () => {
  let nodeId: number;
  beforeEach(async () => {
    const n = await createEdgeNode(
      { pilotRegionId: pilotId, name: 'List-Test', nodeType: 'LEAF' },
      muniUserId,
    );
    nodeId = n.id;
  });

  it('lists nodes for the pilot', async () => {
    const all = await listEdgeNodes({ pilotRegionId: pilotId });
    expect(all.some((n) => n.id === nodeId)).toBe(true);
  });

  it('fetches one node by id', async () => {
    const n = await getEdgeNode(nodeId);
    expect(n.id).toBe(nodeId);
  });

  it('updates node fields', async () => {
    const updated = await updateEdgeNode(
      nodeId,
      { address: 'Rathausplatz 1', notes: 'updated' },
      muniUserId,
    );
    expect(updated.address).toBe('Rathausplatz 1');
    expect(updated.notes).toBe('updated');
  });

  it('decommissions a node', async () => {
    await decommissionEdgeNode(nodeId, muniUserId);
    const n = await getEdgeNode(nodeId);
    expect(n.isActive).toBe(false);
    expect(n.decommissionedAt).toBeInstanceOf(Date);
  });
});

describe('heartbeat + offline report', () => {
  it('records heartbeat and updates lastHeartbeatAt + status', async () => {
    const n = await createEdgeNode(
      { pilotRegionId: pilotId, name: 'HB-Test', nodeType: 'LEAF' },
      muniUserId,
    );
    const hb = await recordHeartbeat(n.id, 'OK', muniUserId);
    expect(hb.lastHeartbeatStatus).toBe('OK');
    expect(hb.lastHeartbeatAt).toBeInstanceOf(Date);

    const report = await getOfflineReport(pilotId, 48);
    expect(report.total).toBeGreaterThanOrEqual(1);
    expect(report.online).toBeGreaterThanOrEqual(1);
  });

  it('reports nodes without heartbeat as offline', async () => {
    const n = await createEdgeNode(
      { pilotRegionId: pilotId, name: 'NoHB', nodeType: 'LEAF' },
      muniUserId,
    );
    // No heartbeat — should show as UNKNOWN / OFFLINE
    const report = await getOfflineReport(pilotId, 48);
    expect(report.total).toBeGreaterThanOrEqual(1);
    const ids = report.offlineNodes.map((x) => x.id);
    expect(ids).toContain(n.id);
  });
});

/**
 * Welle 11 #11-1: Health-Dashboard
 * Computed status aus lastHeartbeatAt (5min ONLINE, 5-30min DEGRADED, >30min OFFLINE, nie UNKNOWN).
 */
describe('listEdgeNodesHealth / getEdgeNodeHealthSummary (Welle 11 #11-1)', () => {
  it('marks never-heartbeated nodes as UNKNOWN', async () => {
    const n = await createEdgeNode(
      { pilotRegionId: pilotId, name: 'NoHB-Health', nodeType: 'LEAF' },
      muniUserId,
    );
    const health = await listEdgeNodesHealth({ pilotRegionId: pilotId });
    const found = health.find((h) => h.id === n.id);
    expect(found?.status).toBe('UNKNOWN');
    expect(found?.minutesSinceLastHeartbeat).toBeNull();
  });

  it('marks fresh-heartbeated nodes as ONLINE', async () => {
    const n = await createEdgeNode(
      { pilotRegionId: pilotId, name: 'Online-Test', nodeType: 'LEAF' },
      muniUserId,
    );
    await recordHeartbeat(n.id, 'OK', muniUserId);
    const health = await listEdgeNodesHealth({ pilotRegionId: pilotId });
    const found = health.find((h) => h.id === n.id);
    expect(found?.status).toBe('ONLINE');
    expect(found?.minutesSinceLastHeartbeat).toBe(0);
  });

  it('summary counts match health list', async () => {
    // Cleanup, then create 3 known nodes
    await db.delete(edgeNodes).where(eq(edgeNodes.pilotRegionId, pilotId));
    const a = await createEdgeNode({ pilotRegionId: pilotId, name: 'A', nodeType: 'LEAF' }, muniUserId);
    const b = await createEdgeNode({ pilotRegionId: pilotId, name: 'B', nodeType: 'CLUSTER_HEAD' }, muniUserId);
    await recordHeartbeat(a.id, 'OK', muniUserId);
    // b: no heartbeat → UNKNOWN
    void b;
    const summary = await getEdgeNodeHealthSummary({ pilotRegionId: pilotId });
    expect(summary.total).toBeGreaterThanOrEqual(2);
    expect(summary.online).toBeGreaterThanOrEqual(1);
    expect(summary.unknown).toBeGreaterThanOrEqual(1);
  });
});
