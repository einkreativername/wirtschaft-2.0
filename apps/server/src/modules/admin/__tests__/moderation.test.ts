import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { eq, like } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL =
    'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
const { users, groups, products, pickupLocations } = await import('../../../db/schema.js');
const {
  listPendingVerifications,
  reviewGroupVerification,
  listProductsAdmin,
  setProductActive,
  softDeleteProductAdmin,
  listPickupLocationsAdmin,
  setPickupLocationActive,
} = await import('../adminService.js');

const PREFIX = 'mod-svc-';

async function cleanup() {
  const gs = await db.select({ id: groups.id }).from(groups).where(like(groups.name, `${PREFIX}%`));
  for (const g of gs) {
    await db.delete(pickupLocations).where(eq(pickupLocations.groupId, g.id));
    await db.delete(products).where(eq(products.groupId, g.id));
  }
  await db.delete(groups).where(like(groups.name, `${PREFIX}%`));
  await db.delete(users).where(like(users.email, `${PREFIX}%`));
}

describe('admin moderation (Welle 6-02)', () => {
  let adminId: number;
  let ownerId: number;
  let groupId: number;
  let productId: number;
  let pickupId: number;

  beforeEach(async () => {
    await cleanup();
    const [admin] = await db
      .insert(users)
      .values({ email: `${PREFIX}admin@wirtschaft.local`, role: 'ADMIN', firstName: 'Admin' })
      .returning();
    const [owner] = await db
      .insert(users)
      .values({ email: `${PREFIX}owner@wirtschaft.local`, role: 'PRODUCER', firstName: 'Owner' })
      .returning();
    adminId = admin!.id;
    ownerId = owner!.id;

    const [g] = await db
      .insert(groups)
      .values({
        name: `${PREFIX}Hof`,
        type: 'BUSINESS',
        subcategory: 'LANDWIRTSCHAFT',
        description: 'Bio-Hof',
        address: 'Dorfstr. 1',
        city: 'Musterstadt',
        postalCode: '12345',
        taxId: 'DE123',
        businessRegistration: 'HRB-1',
        isVerified: false,
        isActive: true,
        createdBy: ownerId,
      })
      .returning();
    groupId = g!.id;

    const [p] = await db
      .insert(products)
      .values({
        groupId,
        name: `${PREFIX}Apfel`,
        category: 'OBST',
        priceCents: 250,
        unit: 'kg',
        isActive: true,
        createdBy: ownerId,
      })
      .returning();
    productId = p!.id;

    const [loc] = await db
      .insert(pickupLocations)
      .values({
        groupId,
        name: `${PREFIX}Hof-Abholung`,
        addressStreet: 'Dorfstr. 1',
        addressCity: 'Musterstadt',
        addressZip: '12345',
        latitude: 52.5,
        longitude: 13.4,
        isActive: true,
      })
      .returning();
    pickupId = loc!.id;
  });

  afterAll(async () => {
    await cleanup();
  });

  it('lists pending BUSINESS verifications with owner info', async () => {
    const { items, total } = await listPendingVerifications(50);
    expect(total).toBeGreaterThanOrEqual(1);
    const item = items.find((i) => i.id === groupId);
    expect(item).toBeDefined();
    expect(item!.ownerEmail).toBe(`${PREFIX}owner@wirtschaft.local`);
    expect(item!.taxId).toBe('DE123');
    expect(item!.city).toBe('Musterstadt');
  });

  it('approve verification sets verified + metadata notes', async () => {
    const updated = await reviewGroupVerification(groupId, adminId, 'approve', 'Alles ok');
    expect(updated.isVerified).toBe(true);
    expect(updated.isActive).toBe(true);
    expect(updated.verifiedBy).toBe(adminId);
    const meta = updated.metadata as { verification?: { decision: string; notes: string } };
    expect(meta.verification?.decision).toBe('approve');
    expect(meta.verification?.notes).toBe('Alles ok');

    const pending = await listPendingVerifications(50);
    expect(pending.items.find((i) => i.id === groupId)).toBeUndefined();
  });

  it('reject verification deactivates group and stores notes', async () => {
    const updated = await reviewGroupVerification(groupId, adminId, 'reject', 'Unterlagen fehlen');
    expect(updated.isVerified).toBe(false);
    expect(updated.isActive).toBe(false);
    const meta = updated.metadata as { verification?: { decision: string } };
    expect(meta.verification?.decision).toBe('reject');
  });

  it('product hide + soft-delete', async () => {
    const hidden = await setProductActive(productId, false);
    expect(hidden.isActive).toBe(false);

    const list = await listProductsAdmin({ q: PREFIX });
    expect(list.products.some((p) => p.id === productId && !p.isActive)).toBe(true);

    await softDeleteProductAdmin(productId);
    const after = await listProductsAdmin({ q: PREFIX });
    expect(after.products.find((p) => p.id === productId)).toBeUndefined();
  });

  it('pickup location toggle active', async () => {
    const list = await listPickupLocationsAdmin({ limit: 50 });
    expect(list.locations.some((l) => l.id === pickupId)).toBe(true);

    const updated = await setPickupLocationActive(pickupId, false);
    expect(updated.isActive).toBe(false);
  });
});
