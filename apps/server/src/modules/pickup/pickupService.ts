/**
 * Pickup-Service (Welle 5 Plan 06)
 *
 * CRUD für Pickup-Locations + Pickup-Slots.
 * - Group-scoped
 * - Staff-only mutations
 * - public read
 */
import { db } from '../../db/client.js';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { pickupLocations, pickupSlots, userGroups } from '../../db/schema.js';
import { eq, and, asc, gte } from 'drizzle-orm';
import { z } from 'zod';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { NotFoundError, ForbiddenError, BadRequestError } from '../../lib/error.js';

const createLocationSchema = z.object({
  name: z.string().min(1).max(128),
  addressStreet: z.string().min(1).max(255),
  addressCity: z.string().min(1).max(128),
  addressZip: z.string().min(1).max(16),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export type CreateLocationInput = z.infer<typeof createLocationSchema>;

async function assertStaff(userId: number, groupId: number) {
  const [membership] = await db.select().from(userGroups)
    .where(and(eq(userGroups.userId, userId), eq(userGroups.groupId, groupId)))
    .limit(1);
  if (!membership || !['OWNER', 'STAFF'].includes(membership.roleInGroup)) {
    throw new ForbiddenError('Staff role required');
  }
}

export async function createPickupLocation(userId: number, groupId: number, input: CreateLocationInput) {
  await assertStaff(userId, groupId);
  const [created] = await db.insert(pickupLocations)
    .values({ groupId, ...input })
    .returning();
  return created;
}

export async function listPickupLocationsForGroup(groupId: number, onlyActive = true) {
  return db.select()
    .from(pickupLocations)
    .where(and(
      eq(pickupLocations.groupId, groupId),
      onlyActive ? eq(pickupLocations.isActive, true) : undefined,
    ));
}

export async function getPickupLocationById(id: number) {
  const [location] = await db.select()
    .from(pickupLocations)
    .where(eq(pickupLocations.id, id))
    .limit(1);
  if (!location) throw new NotFoundError('Pickup location not found');
  return location;
}

const createSlotSchema = z.object({
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  capacity: z.number().int().positive().default(10),
});

export type CreateSlotInput = z.infer<typeof createSlotSchema>;

export async function createPickupSlot(userId: number, locationId: number, input: CreateSlotInput) {
  // IDOR-Check via location
  const [location] = await db.select().from(pickupLocations)
    .where(eq(pickupLocations.id, locationId))
    .limit(1);
  if (!location) throw new NotFoundError('Pickup location not found');
  await assertStaff(userId, location.groupId);

  const startsAt = new Date(input.startsAt);
  const endsAt = new Date(input.endsAt);
  if (endsAt <= startsAt) throw new BadRequestError('endsAt must be after startsAt');

  const [created] = await db.insert(pickupSlots)
    .values({ pickupLocationId: locationId, startsAt, endsAt, capacity: input.capacity })
    .returning();
  return created;
}

export async function listUpcomingSlots(locationId: number) {
  return db.select()
    .from(pickupSlots)
    .where(and(
      eq(pickupSlots.pickupLocationId, locationId),
      gte(pickupSlots.startsAt, new Date()),
    ))
    .orderBy(asc(pickupSlots.startsAt));
}
