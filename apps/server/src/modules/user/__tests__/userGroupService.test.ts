import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
const { users, groups, userGroups, groupInvitations } = await import('../../../db/schema.js');
const { userGroupService } = await import('../userGroupService.js');

async function cleanupTestData() {
  // Cleanup in reverse-dependency order
  await db.delete(groupInvitations);
  // Alle Test-Groups löschen (created_by Foreign-Key muss weg sein)
  await db.delete(userGroups);
  await db.delete(groups).where(eq(groups.name, 'Test-GROUP Consumer'));
  await db.delete(groups).where(eq(groups.name, 'Test-GROUP Hof Sonnenschein'));
  await db.delete(groups).where(eq(groups.name, 'Test-GROUP Tischlerei Müller'));
  await db.delete(groups).where(eq(groups.name, 'Test-GROUP Hausverwaltung Schmidt'));
  await db.delete(groups).where(eq(groups.name, 'Test-GROUP Gemeinde Löcknitz'));
  await db.delete(groups).where(eq(groups.name, 'Test-GROUP Business'));
  await db.delete(groups).where(eq(groups.name, 'Test-GROUP Team'));
  // Test-Users löschen
  await db.delete(users).where(eq(users.email, 'group-test@wirtschaft.local'));
  await db.delete(users).where(eq(users.email, 'group-test2@wirtschaft.local'));
}

describe('userGroupService.createGroup + addMember', () => {
  beforeEach(async () => {
    await cleanupTestData();
  });

  afterAll(async () => {
    await cleanupTestData();
  });

  it('creates a CONSUMER group (auto-primary)', async () => {
    const [user] = await db.insert(users).values({
      email: 'group-test@wirtschaft.local',
      firstName: 'Group',
      lastName: 'Test',
    }).returning();

    const group = await userGroupService.createGroup({
      type: 'CONSUMER',
      name: 'Test-GROUP Consumer',
      ownerUserId: user.id,
    });

    expect(group.type).toBe('CONSUMER');
    expect(group.name).toBe('Test-GROUP Consumer');

    // Verify user is member with OWNER role + is_primary=true (first group)
    const memberships = await userGroupService.getUserGroups(user.id);
    expect(memberships.length).toBe(1);
    expect(memberships[0].roleInGroup).toBe('OWNER');
    expect(memberships[0].isPrimary).toBe(true);
  });

  it('creates a BUSINESS group with subcategory LANDWIRTSCHAFT', async () => {
    const [user] = await db.insert(users).values({
      email: 'group-test@wirtschaft.local',
      firstName: 'Group',
      lastName: 'Test',
    }).returning();

    const group = await userGroupService.createGroup({
      type: 'BUSINESS',
      name: 'Test-GROUP Hof Sonnenschein',
      subcategory: 'LANDWIRTSCHAFT',
      ownerUserId: user.id,
    });

    expect(group.type).toBe('BUSINESS');
    expect(group.subcategory).toBe('LANDWIRTSCHAFT');
  });

  it('creates a BUSINESS group with subcategory HANDWERK (Tischler)', async () => {
    const [user] = await db.insert(users).values({
      email: 'group-test@wirtschaft.local',
      firstName: 'Group',
      lastName: 'Test',
    }).returning();

    const group = await userGroupService.createGroup({
      type: 'BUSINESS',
      name: 'Test-GROUP Tischlerei Müller',
      subcategory: 'HANDWERK',
      ownerUserId: user.id,
    });

    expect(group.subcategory).toBe('HANDWERK');
  });

  it('creates a BUSINESS group with subcategory HAUSVERWALTUNG', async () => {
    const [user] = await db.insert(users).values({
      email: 'group-test@wirtschaft.local',
      firstName: 'Group',
      lastName: 'Test',
    }).returning();

    const group = await userGroupService.createGroup({
      type: 'BUSINESS',
      name: 'Test-GROUP Hausverwaltung Schmidt',
      subcategory: 'HAUSVERWALTUNG',
      ownerUserId: user.id,
    });

    expect(group.subcategory).toBe('HAUSVERWALTUNG');
  });

  it('creates a MUNICIPAL group', async () => {
    const [user] = await db.insert(users).values({
      email: 'group-test@wirtschaft.local',
      firstName: 'Group',
      lastName: 'Test',
    }).returning();

    const group = await userGroupService.createGroup({
      type: 'MUNICIPAL',
      name: 'Test-GROUP Gemeinde Löcknitz',
      ownerUserId: user.id,
    });

    expect(group.type).toBe('MUNICIPAL');
  });
});

describe('userGroupService.getUserGroups (multi-role)', () => {
  beforeEach(async () => {
    await cleanupTestData();
  });

  afterAll(async () => {
    await cleanupTestData();
  });

  it('returns multiple groups for user with multiple roles', async () => {
    const [user] = await db.insert(users).values({
      email: 'group-test@wirtschaft.local',
      firstName: 'Multi',
      lastName: 'Role',
    }).returning();

    // User is consumer + business-owner
    await userGroupService.createGroup({
      type: 'CONSUMER',
      name: 'Test-GROUP Consumer',
      ownerUserId: user.id,
    });
    await userGroupService.createGroup({
      type: 'BUSINESS',
      name: 'Test-GROUP Business',
      subcategory: 'HANDWERK',
      ownerUserId: user.id,
    });

    const groups = await userGroupService.getUserGroups(user.id);
    expect(groups.length).toBe(2);
    // Primary group is consumer (first created)
    const primary = groups.find((g) => g.isPrimary);
    expect(primary).toBeDefined();
    // Exactly 1 primary group
    const primaryCount = groups.filter((g) => g.isPrimary).length;
    expect(primaryCount).toBe(1);
  });

  it('returns empty array for user without groups', async () => {
    const [user] = await db.insert(users).values({
      email: 'group-test@wirtschaft.local',
    }).returning();

    const groups = await userGroupService.getUserGroups(user.id);
    expect(groups).toEqual([]);
  });
});

describe('userGroupService.addMember', () => {
  beforeEach(async () => {
    await cleanupTestData();
  });

  afterAll(async () => {
    await cleanupTestData();
  });

  it('adds a second user to a group as STAFF', async () => {
    const [owner] = await db.insert(users).values({
      email: 'group-test@wirtschaft.local',
    }).returning();
    const [newMember] = await db.insert(users).values({
      email: 'group-test2@wirtschaft.local',
    }).returning();

    const group = await userGroupService.createGroup({
      type: 'BUSINESS',
      name: 'Test-GROUP Team',
      subcategory: 'HANDWERK',
      ownerUserId: owner.id,
    });

    const membership = await userGroupService.addMember({
      groupId: group.id,
      userId: newMember.id,
      roleInGroup: 'STAFF',
      invitedBy: owner.id,
    });

    expect(membership.roleInGroup).toBe('STAFF');

    const memberGroups = await userGroupService.getUserGroups(newMember.id);
    expect(memberGroups.length).toBe(1);
    expect(memberGroups[0].roleInGroup).toBe('STAFF');
  });
});
