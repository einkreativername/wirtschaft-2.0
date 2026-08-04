/**
 * Group-Service (Welle 5 Plan 06)
 *
 * Group-Management: updateGroup, listMembers, inviteMember,
 * changeMemberRole, removeMember.
 *
 * IDOR-Sicherheit: staff/owner-only mutations, public member-list.
 */
import { db } from '../../db/client.js';
import { groups, users, userGroups } from '../../db/schema.js';
import { eq, and, asc } from 'drizzle-orm';
import { z } from 'zod';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { NotFoundError, ForbiddenError, BadRequestError, ConflictError } from '../../lib/error.js';
import { sendPushToUser } from '../notifications/pushService.js';

const updateGroupSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional(),
  subcategory: z.enum(['LANDWIRTSCHAFT', 'HANDWERK', 'HAUSVERWALTUNG', 'DIENSTLEISTUNG', 'GASTRO', 'GESUNDHEIT', 'BILDUNG', 'SONSTIGE']).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  addressStreet: z.string().max(255).optional(),
  addressCity: z.string().max(128).optional(),
  addressZip: z.string().max(16).optional(),
  avatarUrl: z.string().url().optional(),
});

export type UpdateGroupInput = z.infer<typeof updateGroupSchema>;

async function assertStaffOrOwner(userId: number, groupId: number) {
  const [membership] = await db.select().from(userGroups)
    .where(and(eq(userGroups.userId, userId), eq(userGroups.groupId, groupId)))
    .limit(1);
  if (!membership || !['OWNER', 'STAFF'].includes(membership.roleInGroup)) {
    throw new ForbiddenError('Staff role required');
  }
  return membership;
}

export async function updateGroup(userId: number, groupId: number, input: UpdateGroupInput) {
  await assertStaffOrOwner(userId, groupId);
  // Coerce empty strings to undefined to avoid PG errors on optional fields
  const cleaned = Object.fromEntries(
    Object.entries(input).filter(([_, v]) => v !== '' && v !== undefined && v !== null)
  );
  const [updated] = await db.update(groups)
    // Drizzle-Partial-Update — Typ wird durch das Schema validiert
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Drizzle spread update
    .set({ ...cleaned, updatedAt: new Date() } as any)
    .where(eq(groups.id, groupId))
    .returning();
  if (!updated) throw new NotFoundError('Group not found');
  return updated;
}

export async function listMembers(userId: number, groupId: number) {
  // Members sind öffentlich für authenticated users
  return db.select({
    userId: userGroups.userId,
    roleInGroup: userGroups.roleInGroup,
    joinedAt: userGroups.joinedAt,
    firstName: users.firstName,
    lastName: users.lastName,
    email: users.email,
  })
    .from(userGroups)
    .innerJoin(users, eq(users.id, userGroups.userId))
    .where(eq(userGroups.groupId, groupId))
    .orderBy(asc(userGroups.roleInGroup)); // OWNER first
}

export async function inviteMemberByEmail(userId: number, groupId: string, email: string) {
  const groupIdNum = Number(groupId);
  await assertStaffOrOwner(userId, groupIdNum);

  // Find user by email
  const [target] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!target) throw new NotFoundError('User not found');

  // Already a member?
  const existing = await db.select().from(userGroups)
    .where(and(eq(userGroups.userId, target.id), eq(userGroups.groupId, groupIdNum)))
    .limit(1);
  if (existing[0]) throw new ConflictError('Already a member');

  const [created] = await db.insert(userGroups)
    .values({ userId: target.id, groupId: groupIdNum, roleInGroup: 'MEMBER' })
    .returning();

  // Send push-notification
  await sendPushToUser(target.id, {
    title: 'Du wurdest zu einer Gruppe hinzugefügt',
    body: `Du bist jetzt Mitglied einer Gruppe.`,
    data: { url: `/groups/${groupIdNum}`, type: 'group.member_added' },
  });

  return created;
}

export async function changeMemberRole(userId: number, groupId: number, targetUserId: number, newRole: 'OWNER' | 'STAFF' | 'MEMBER' | 'VIEWER') {
  // Only OWNER can change roles
  const ownerCheck = await db.select().from(userGroups)
    .where(and(
      eq(userGroups.userId, userId),
      eq(userGroups.groupId, groupId),
      eq(userGroups.roleInGroup, 'OWNER'),
    ))
    .limit(1);
  if (!ownerCheck[0]) throw new ForbiddenError('Owner role required');

  const [updated] = await db.update(userGroups)
    .set({ roleInGroup: newRole, updatedAt: new Date() })
    .where(and(eq(userGroups.userId, targetUserId), eq(userGroups.groupId, groupId)))
    .returning();
  if (!updated) throw new NotFoundError('Member not found');
  return updated;
}

export async function removeMember(userId: number, groupId: number, targetUserId: number) {
  // OWNER or self-removal
  const isOwner = await db.select().from(userGroups)
    .where(and(
      eq(userGroups.userId, userId),
      eq(userGroups.groupId, groupId),
      eq(userGroups.roleInGroup, 'OWNER'),
    ))
    .limit(1);
  if (!isOwner[0] && userId !== targetUserId) {
    throw new ForbiddenError('Owner or self required');
  }

  await db.delete(userGroups)
    .where(and(eq(userGroups.userId, targetUserId), eq(userGroups.groupId, groupId)));
}
