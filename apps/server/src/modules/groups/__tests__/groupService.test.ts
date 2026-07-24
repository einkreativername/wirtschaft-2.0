import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
const { users, groups, userGroups } = await import('../../../db/schema.js');
const { updateGroup, listMembers, inviteMemberByEmail, changeMemberRole, removeMember } = await import('../groupService.js');

async function cleanup() {
  // TRUNCATE-CASCADE-Light: alle Test-Daten in korrekter Reihenfolge
  // Wichtig: groups.created_by hat KEIN ON DELETE CASCADE → erst groups löschen, dann users
  const emails = `('groupsvc-test@wirtschaft.local', 'groupsvc-test-2@wirtschaft.local', 'invitee@wirtschaft.local')`;
  await db.execute(`
    DELETE FROM wirtschaft2.orders WHERE consumer_id IN (SELECT id FROM wirtschaft2.users WHERE email IN ${emails});
    DELETE FROM wirtschaft2.cart_items WHERE cart_id IN (SELECT id FROM wirtschaft2.carts WHERE user_id IN (SELECT id FROM wirtschaft2.users WHERE email IN ${emails}));
    DELETE FROM wirtschaft2.carts WHERE user_id IN (SELECT id FROM wirtschaft2.users WHERE email IN ${emails});
    DELETE FROM wirtschaft2.order_items WHERE order_id NOT IN (SELECT id FROM wirtschaft2.orders);
    DELETE FROM wirtschaft2.payments WHERE order_id NOT IN (SELECT id FROM wirtschaft2.orders);
    DELETE FROM wirtschaft2.products WHERE created_by IN (SELECT id FROM wirtschaft2.users WHERE email IN ${emails});
    DELETE FROM wirtschaft2.groups WHERE created_by IN (SELECT id FROM wirtschaft2.users WHERE email IN ${emails}) OR name = 'GroupSvc-Test-Hof';
    DELETE FROM wirtschaft2.pickup_locations WHERE group_id NOT IN (SELECT id FROM wirtschaft2.groups);
    DELETE FROM wirtschaft2.pickup_slots WHERE pickup_location_id NOT IN (SELECT id FROM wirtschaft2.pickup_locations);
    DELETE FROM wirtschaft2.user_groups WHERE user_id IN (SELECT id FROM wirtschaft2.users WHERE email IN ${emails});
    DELETE FROM wirtschaft2.user_groups WHERE group_id NOT IN (SELECT id FROM wirtschaft2.groups);
    DELETE FROM wirtschaft2.users WHERE email IN ${emails};
  `);
}

async function setupTestData() {
  const [owner] = await db.insert(users).values({
    email: 'groupsvc-test@wirtschaft.local',
    firstName: 'Owner',
    lastName: 'Test',
  }).returning();

  const [member] = await db.insert(users).values({
    email: 'groupsvc-test-2@wirtschaft.local',
    firstName: 'Member',
    lastName: 'Test',
  }).returning();

  const [group] = await db.insert(groups).values({
    name: 'GroupSvc-Test-Hof',
    type: 'BUSINESS',
    subcategory: 'LANDWIRTSCHAFT',
    createdBy: owner.id,
  }).returning();

  await db.insert(userGroups).values({
    userId: owner.id,
    groupId: group.id,
    roleInGroup: 'OWNER',
    isPrimary: true,
  });

  return { owner, member, group };
}

describe('groupService', () => {
  beforeEach(async () => { await cleanup(); });
  afterAll(async () => { await cleanup(); });

  describe('updateGroup', () => {
    it('owner can update group', async () => {
      const { owner, group } = await setupTestData();
      const updated = await updateGroup(owner.id, group.id, { name: 'Neuer Name' });
      expect(updated.name).toBe('Neuer Name');
    });

    it('non-staff cannot update group', async () => {
      const { member, group } = await setupTestData();
      // First add member as MEMBER (not staff)
      await db.insert(userGroups).values({
        userId: member.id, groupId: group.id, roleInGroup: 'MEMBER', isPrimary: true,
      });
      await expect(updateGroup(member.id, group.id, { name: 'Hacked' }))
        .rejects.toThrow(/Staff role/);
    });
  });

  describe('listMembers', () => {
    it('lists all members', async () => {
      const { owner, member, group } = await setupTestData();
      await db.insert(userGroups).values({
        userId: member.id, groupId: group.id, roleInGroup: 'STAFF', isPrimary: true,
      });

      const members = await listMembers(owner.id, group.id);
      expect(members.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('inviteMemberByEmail', () => {
    it('owner can invite existing user by email', async () => {
      const { owner, group } = await setupTestData();
      // Create invitee first
      await db.insert(users).values({
        email: 'invitee@wirtschaft.local',
        firstName: 'Invitee',
        lastName: 'Test',
      });

      const result = await inviteMemberByEmail(owner.id, group.id.toString(), 'invitee@wirtschaft.local');
      expect(result.userId).toBeDefined();
      expect(result.roleInGroup).toBe('MEMBER');
    });

    it('throws NotFound for non-existent email', async () => {
      const { owner, group } = await setupTestData();
      await expect(inviteMemberByEmail(owner.id, group.id.toString(), 'nobody@wirtschaft.local'))
        .rejects.toThrow(/User not found/);
    });

    it('throws Conflict when already a member', async () => {
      const { owner, member, group } = await setupTestData();
      await db.insert(userGroups).values({
        userId: member.id, groupId: group.id, roleInGroup: 'MEMBER', isPrimary: true,
      });
      await expect(inviteMemberByEmail(owner.id, group.id.toString(), member.email))
        .rejects.toThrow(/Already a member/);
    });
  });

  describe('changeMemberRole', () => {
    it('owner can change member role to STAFF', async () => {
      const { owner, member, group } = await setupTestData();
      await db.insert(userGroups).values({
        userId: member.id, groupId: group.id, roleInGroup: 'MEMBER', isPrimary: true,
      });

      const updated = await changeMemberRole(owner.id, group.id, member.id, 'STAFF');
      expect(updated.roleInGroup).toBe('STAFF');
    });

    it('non-owner cannot change roles', async () => {
      const { owner, member, group } = await setupTestData();
      // member is STAFF, target user is MEMBER (created by member's perspective)
      await db.insert(userGroups).values({
        userId: member.id, groupId: group.id, roleInGroup: 'STAFF', isPrimary: true,
      });
      // demote owner to MEMBER for this test
      await db.update(userGroups)
        .set({ roleInGroup: 'MEMBER' })
        .where(and(eq(userGroups.userId, owner.id), eq(userGroups.groupId, group.id)));
      // Try to change owner's role to STAFF (but member is only STAFF, not OWNER)
      await expect(changeMemberRole(member.id, group.id, owner.id, 'STAFF'))
        .rejects.toThrow(/Owner role/);
    });
  });

  describe('removeMember', () => {
    it('member can self-remove', async () => {
      const { member, group } = await setupTestData();
      await db.insert(userGroups).values({
        userId: member.id, groupId: group.id, roleInGroup: 'MEMBER', isPrimary: true,
      });

      await removeMember(member.id, group.id, member.id);
      const [exists] = await db.select().from(userGroups)
        .where(and(eq(userGroups.userId, member.id), eq(userGroups.groupId, group.id)));
      expect(exists).toBeUndefined();
    });
  });
});

import { and } from 'drizzle-orm';
