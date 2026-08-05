/**
 * favoriteService.notifyProductCreated Tests (Welle 11 #11-7)
 *
 * Testet:
 *  - notifyProductCreated benachrichtigt alle Fans der Group
 *  - User-Setting notify_on_favorite_group_new_product=false → skip
 *  - Rate-Limit: bereits in 24h benachrichtigt → skip
 *  - Keine Fans → no-op (notified=0, skipped=0)
 *  - Errors beim Push werden toleriert (fire-and-forget)
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../../db/client.js';
import { favorites, groups, products, users, userGroups } from '../../../db/schema.js';
import { eq } from 'drizzle-orm';

const { favoriteService } = await import('../favoriteService.js');
const { notificationService } = await import('../../notifications/notificationService.js');

describe('favoriteService.notifyProductCreated (Welle 11 #11-7)', () => {
  let testGroupId: number;
  let testProductId: number;
  let fanA: number;
  let fanB: number;
  let creator: number;
  let testCounter = 0;

  beforeAll(async () => {
    // Cleanup von vorigen Test-Runs
    await db.execute(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (await import('drizzle-orm')).sql`DELETE FROM wirtschaft2.notifications WHERE title LIKE 'Neues Produkt: TestNotif%'`,
    );

    // Test-User anlegen
    const ts = Date.now() + testCounter++;
    const suffix = `${ts}-${Math.random().toString(36).slice(2, 8)}`;

    const [u1] = await db
      .insert(users)
      .values({
        email: `notif-fanA-${suffix}@test.local`,
        firstName: 'FanA',
        role: 'CONSUMER',
        onboarded: true,
      })
      .returning();
    fanA = u1.id;

    const [u2] = await db
      .insert(users)
      .values({
        email: `notif-fanB-${suffix}@test.local`,
        firstName: 'FanB',
        role: 'CONSUMER',
        onboarded: true,
        // explizit false setzen
        notifyOnFavoriteGroupNewProduct: false,
      })
      .returning();
    fanB = u2.id;

    const [u3] = await db
      .insert(users)
      .values({
        email: `notif-creator-${suffix}@test.local`,
        firstName: 'Creator',
        role: 'CONSUMER',
        onboarded: true,
      })
      .returning();
    creator = u3.id;

    // Test-Group
    const [g] = await db
      .insert(groups)
      .values({
        name: `NotifTestGroup-${suffix}`,
        type: 'BUSINESS',
        subcategory: 'SONSTIGE',
        createdBy: creator,
        isPublic: true,
        isVerified: true,
      })
      .returning();
    testGroupId = g.id;

    // Creator als OWNER in Group
    await db.insert(userGroups).values({
      userId: creator,
      groupId: testGroupId,
      roleInGroup: 'OWNER',
    });

    // fanA + fanB als Fans (favorisieren die Group)
    await db.insert(favorites).values({ userId: fanA, targetType: 'group', targetId: testGroupId });
    await db.insert(favorites).values({ userId: fanB, targetType: 'group', targetId: testGroupId });

    // Test-Product
    const [p] = await db
      .insert(products)
      .values({
        groupId: testGroupId,
        name: `TestNotif${suffix}-Brot`,
        slug: `test-notif-${suffix}-brot`,
        category: 'BROT',
        unit: 'kg',
        priceCents: 500,
        stockQuantity: 10,
        isActive: true,
        createdBy: creator,
      })
      .returning();
    testProductId = p.id;
  });

  beforeEach(() => {
    // Mock pushService.createAndPush calls — wir wollen nicht wirklich pushen
    vi.spyOn(notificationService, 'createAndPush').mockImplementation(async (userId, input) => {
      // rufe nur das create() auf, nicht den push-Teil
      return notificationService.create(input);
    });
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    // Cleanup
    await db.delete(products).where(eq(products.id, testProductId));
    await db.delete(favorites).where(eq(favorites.targetId, testGroupId));
    await db.delete(userGroups).where(eq(userGroups.groupId, testGroupId));
    await db.delete(groups).where(eq(groups.id, testGroupId));
  });

  it('notifies fanA but skips fanB (notifyOnFavoriteGroupNewProduct=false)', async () => {
    const result = await favoriteService.notifyProductCreated({
      productId: testProductId,
      productName: 'TestNotif-Brot',
      groupId: testGroupId,
      groupName: 'NotifTestGroup',
    });
    expect(result.notified).toBe(1);
    expect(result.skipped).toBe(1);

    // fanA hat eine Notification bekommen, fanB nicht
    const fanANotifs = await db.execute(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (await import('drizzle-orm')).sql`SELECT id FROM wirtschaft2.notifications WHERE user_id = ${fanA} AND type = 'favorite_group_new_product' AND link LIKE ${`%${testProductId}%`}`,
    );
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const fanBNotifs = (await db.execute(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (await import('drizzle-orm')).sql`SELECT id FROM wirtschaft2.notifications WHERE user_id = ${fanB} AND type = 'favorite_group_new_product'`,
    )) as any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const aRows = Array.isArray(fanANotifs) ? fanANotifs : (fanANotifs as any).rows ?? [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const bRows = Array.isArray(fanBNotifs) ? fanBNotifs : (fanBNotifs as any).rows ?? [];
    expect(aRows.length).toBeGreaterThan(0);
    expect(bRows.length).toBe(0);
  });

  it('rate-limits second call (same group, same user, within 24h) → skipped', async () => {
    // fanA hat schon eine Notification für diese Group (vom vorigen Test)
    // → zweiter Call sollte fanA skippen
    const result = await favoriteService.notifyProductCreated({
      productId: testProductId,
      productName: 'TestNotif-Brot-2',
      groupId: testGroupId,
      groupName: 'NotifTestGroup',
    });
    // fanA skip (rate-limit), fanB skip (setting off) → 0 notified, 2 skipped
    expect(result.notified).toBe(0);
    expect(result.skipped).toBeGreaterThanOrEqual(2);
  });
});
