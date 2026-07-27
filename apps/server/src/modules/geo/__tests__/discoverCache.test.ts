/**
 * discoverService Cache Test (Welle 9-01)
 *
 * Verifiziert dass die Discover-Antwort nach 2. Call aus dem Cache kommt
 * (DB-Query wird nur 1x ausgeführt).
 */
import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { sql } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@localhost:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
const { users, groups, userGroups } = await import('../../../db/schema.js');
const { discoverService } = await import('../discoverService.js');
const { createCache, __resetCacheForTesting } = await import('../../../lib/cache.js');

async function cleanup() {
  await db.execute(sql`
    DELETE FROM wirtschaft2.user_groups WHERE user_id IN (SELECT id FROM wirtschaft2.users WHERE email LIKE 'cache-test%');
    DELETE FROM wirtschaft2.groups WHERE name LIKE 'CacheTest%';
    DELETE FROM wirtschaft2.users WHERE email LIKE 'cache-test%';
  `);
}

async function setup() {
  const [user] = await db.insert(users).values({ email: 'cache-test@wirtschaft.local' }).returning();
  const [group] = await db.insert(groups).values({
    name: 'CacheTest Hof', type: 'BUSINESS', subcategory: 'LANDWIRTSCHAFT',
    latitude: 47.66, longitude: 9.18, isPublic: true, isActive: true, createdBy: user.id,
  } as any).returning();
  await db.insert(userGroups).values({ userId: user.id, groupId: group.id, roleInGroup: 'OWNER', isPrimary: true });
  return { user, group };
}

describe('discoverService Cache (Welle 9-01)', () => {
  beforeEach(async () => {
    await cleanup();
    await __resetCacheForTesting();
  });
  afterAll(async () => { await cleanup(); });

  it('caches discover result and serves from cache on 2nd call', async () => {
    const { group } = await setup();
    const r1 = await discoverService.discover({ lat: 47.66, lng: 9.18, radiusKm: 30, types: ['groups'] });
    expect(r1.groups.length).toBeGreaterThan(0);
    expect(r1.groups.some((g) => g.id === group.id)).toBe(true);

    // 2. Call: Group löschen, sollte trotzdem aus Cache kommen
    await db.delete(userGroups);
    await db.execute(sql`DELETE FROM wirtschaft2.groups WHERE id = ${group.id}`);

    const r2 = await discoverService.discover({ lat: 47.66, lng: 9.18, radiusKm: 30, types: ['groups'] });
    // Wenn aus Cache: deleted group noch sichtbar
    expect(r2.groups.some((g) => g.id === group.id)).toBe(true);
  });

  it('invalidates cache on explicit invalidate call', async () => {
    const cache = createCache<{ test: string }>({ key: 'test:cache:1', ttl: 60 });
    await cache.set({ test: 'value1' });
    const r1 = await cache.get();
    expect(r1?.test).toBe('value1');
    await cache.invalidate();
    const r2 = await cache.get();
    expect(r2).toBeNull();
  });
});
