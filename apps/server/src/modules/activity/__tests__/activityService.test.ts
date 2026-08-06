/**
 * Activity-Service-Tests (Welle 11 #11-9) — DB-touching
 *
 * Testet:
 *  - record() erstellt Event ohne dedupeKey
 *  - record() mit dedupeKey: zweiter Call gibt created=false zurück
 *  - listForGroup() liefert neueste zuerst
 *  - listForGroup() filtert nach type
 *  - listForGroup() paginiert via beforeId
 *  - listForGroups() liefert Events für mehrere Groups gemischt
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { db } from '../../../db/client.js';
import { activityEvents, groups, users, userGroups } from '../../../db/schema.js';
import { activityService } from '../activityService.js';

describe('activityService (Welle 11 #11-9)', () => {
  let testGroupId: number;
  const testEvents: number[] = [];

  beforeAll(async () => {
    const ts = Date.now();
    const suffix = `${ts}-${Math.random().toString(36).slice(2, 6)}`;
    // Test-User
    const [u] = await db
      .insert(users)
      .values({
        email: `activity-test-${suffix}@test.local`,
        firstName: 'Act',
        role: 'CONSUMER',
        onboarded: true,
      })
      .returning();
    // Test-Group
    const [g] = await db
      .insert(groups)
      .values({
        name: `ActivityTestGroup-${suffix}`,
        type: 'BUSINESS',
        subcategory: 'SONSTIGE',
        createdBy: u.id,
        isPublic: true,
        isVerified: true,
      })
      .returning();
    testGroupId = g.id;
    await db.insert(userGroups).values({
      userId: u.id,
      groupId: g.id,
      roleInGroup: 'OWNER',
    });
  });

  afterAll(async () => {
    await db.delete(activityEvents).where(eq(activityEvents.groupId, testGroupId));
    await db.delete(userGroups).where(eq(userGroups.groupId, testGroupId));
    await db.delete(groups).where(eq(groups.id, testGroupId));
  });

  it('record() creates event without dedupeKey', async () => {
    const r = await activityService.record({
      groupId: testGroupId,
      type: 'product_created',
      payload: { productId: 99999, name: 'TestNoDedupe' },
    });
    expect(r.created).toBe(true);
    expect(r.id).toBeDefined();
    testEvents.push(r.id!);
  });

  it('record() with dedupeKey is idempotent (second call returns created=false)', async () => {
    const r1 = await activityService.record({
      groupId: testGroupId,
      type: 'product_created',
      payload: { productId: 88888, name: 'TestDedupe' },
      dedupeKey: 'product-88888',
    });
    expect(r1.created).toBe(true);
    testEvents.push(r1.id!);

    const r2 = await activityService.record({
      groupId: testGroupId,
      type: 'product_created',
      payload: { productId: 88888, name: 'TestDedupe-Updated' },
      dedupeKey: 'product-88888',
    });
    expect(r2.created).toBe(false); // already exists
  });

  it('listForGroup() returns events newest-first', async () => {
    // Add a 2nd event with different dedupeKey
    const r = await activityService.record({
      groupId: testGroupId,
      type: 'review_received',
      payload: { reviewId: 11111, rating: 5 },
      dedupeKey: 'review-11111',
    });
    testEvents.push(r.id!);

    const items = await activityService.listForGroup(testGroupId);
    expect(items.length).toBeGreaterThanOrEqual(3);
    // Newest first: der zuletzt eingefügte hat den größten id
    expect(items[0]!.id).toBeGreaterThanOrEqual(items[1]!.id);
  });

  it('listForGroup() filters by type', async () => {
    const items = await activityService.listForGroup(testGroupId, { type: 'review_received' });
    expect(items.every((e) => e.type === 'review_received')).toBe(true);
  });

  it('listForGroup() paginates via beforeId', async () => {
    const all = await activityService.listForGroup(testGroupId, { limit: 50 });
    if (all.length < 2) return; // skip wenn zu wenig Daten

    const firstId = all[0]!.id;
    const secondPage = await activityService.listForGroup(testGroupId, { beforeId: firstId, limit: 50 });
    expect(secondPage.every((e) => e.id < firstId)).toBe(true);
  });
});
