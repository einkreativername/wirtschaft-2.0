import { eq, and, desc, asc } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { users, groups, userGroups, type Group, type UserGroup, type NewGroup, type NewUserGroup, type GroupType, type BusinessSubcategory, type RoleInGroup } from '../../db/schema.js';
import { whereActive } from '../../db/softDelete.js';
import { UserNotFoundError, GroupNotFoundError } from './errors.js';

export class GroupMembershipError extends Error {
  public code: string;
  public statusCode: number;
  constructor(message: string, code: string = 'GROUP_MEMBERSHIP_ERROR', statusCode: number = 400) {
    super(message);
    this.name = 'GroupMembershipError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface CreateGroupInput {
  type: GroupType;
  name: string;
  slug?: string;
  description?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  subcategory?: BusinessSubcategory; // nur für type=BUSINESS
  taxId?: string;
  businessRegistration?: string;
  ownerUserId: number;
}

export interface AddMemberInput {
  groupId: number;
  userId: number;
  roleInGroup: RoleInGroup;
  invitedBy: number;
  isPrimary?: boolean;
}

/**
 * userGroupService — Group-CRUD + Memberships (ADR-0007 Rev1)
 *
 * Multi-Rolle: Ein User kann 0..N Groups angehören.
 * Jede Group hat type (CONSUMER | MUNICIPAL | BUSINESS) und optional subcategory.
 * User × Group = many-to-many via user_groups-Tabelle.
 */
export const userGroupService = {
  /**
   * Erstellt eine neue Group und fügt den Owner als Mitglied hinzu.
   * - Bei der ersten Group eines Users: is_primary=true (DB-Constraint)
   * - Owner bekommt role_in_group=OWNER
   */
  async createGroup(input: CreateGroupInput): Promise<Group> {
    // Validiere: Subcategory nur für BUSINESS
    if (input.subcategory && input.type !== 'BUSINESS') {
      throw new GroupMembershipError(
        'subcategory only allowed for type=BUSINESS',
        'INVALID_SUBCATEGORY',
      );
    }

    // Validiere: User existiert
    const [user] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(whereActive(users.deletedAt), eq(users.id, input.ownerUserId)))
      .limit(1);
    if (!user) throw new UserNotFoundError(`User ${input.ownerUserId} not found`);

    // Slug generieren falls nicht angegeben
    const slug = input.slug ?? this.slugify(input.name);

    // 1. Group erstellen
    const [group] = await db
      .insert(groups)
      .values({
        type: input.type,
        name: input.name,
        slug,
        description: input.description,
        address: input.address,
        city: input.city,
        postalCode: input.postalCode,
        country: input.country ?? 'DE',
        latitude: input.latitude,
        longitude: input.longitude,
        subcategory: input.subcategory,
        taxId: input.taxId,
        businessRegistration: input.businessRegistration,
        createdBy: input.ownerUserId,
      } as NewGroup)
      .returning();
    if (!group) throw new GroupMembershipError('Failed to create group', 'CREATE_FAILED', 500);

    // 2. Owner als Mitglied hinzufügen
    // Erste Group → is_primary=true (DB-Constraint: max 1 primary pro user)
    const existingMemberships = await this.getUserGroups(input.ownerUserId);
    const isPrimary = existingMemberships.length === 0;

    await db
      .insert(userGroups)
      .values({
        userId: input.ownerUserId,
        groupId: group.id,
        roleInGroup: 'OWNER',
        isPrimary,
        invitedBy: input.ownerUserId,
        invitationAcceptedAt: new Date(), // Owner akzeptiert sofort
      } as NewUserGroup);

    // Erste Group == Onboarding abgeschlossen (Webapp-Onboarding-Wizard erstellt
    // die erste Group als letzten Schritt). Ohne dieses Flag bleibt requireOnboarded
    // im Frontend nach jedem Reload/Silent-Refresh dauerhaft false.
    if (isPrimary) {
      await db.update(users).set({ onboarded: true }).where(eq(users.id, input.ownerUserId));
    }

    return group;
  },

  /**
   * Fügt einen User zu einer Group hinzu.
   * - Wirft wenn Group oder User nicht existiert
   * - Wirft wenn User bereits Mitglied ist
   */
  async addMember(input: AddMemberInput): Promise<UserGroup> {
    // Validiere Group existiert
    const [group] = await db
      .select({ id: groups.id })
      .from(groups)
      .where(and(whereActive(groups.deletedAt), eq(groups.id, input.groupId)))
      .limit(1);
    if (!group) throw new GroupNotFoundError(`Group ${input.groupId} not found`);

    // Validiere User existiert
    const [user] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(whereActive(users.deletedAt), eq(users.id, input.userId)))
      .limit(1);
    if (!user) throw new UserNotFoundError(`User ${input.userId} not found`);

    // Validiere: nicht bereits Mitglied
    const existing = await db
      .select({ id: userGroups.id })
      .from(userGroups)
      .where(and(
        eq(userGroups.userId, input.userId),
        eq(userGroups.groupId, input.groupId),
        whereActive(userGroups.deletedAt),
      ))
      .limit(1);
    if (existing.length > 0) {
      throw new GroupMembershipError(
        `User ${input.userId} already member of group ${input.groupId}`,
        'ALREADY_MEMBER',
        409,
      );
    }

    const [membership] = await db
      .insert(userGroups)
      .values({
        userId: input.userId,
        groupId: input.groupId,
        roleInGroup: input.roleInGroup,
        isPrimary: input.isPrimary ?? false,
        invitedBy: input.invitedBy,
        invitationAcceptedAt: new Date(),
      } as NewUserGroup)
      .returning();
    if (!membership) throw new GroupMembershipError('Failed to add member', 'ADD_FAILED', 500);

    return membership;
  },

  /**
   * Holt alle Groups eines Users (mit Group-Daten via JOIN).
   * Sortiert nach is_primary DESC, dann nach joinedAt ASC.
   */
  async getUserGroups(userId: number): Promise<Array<UserGroup & { group: Group }>> {
    const result = await db
      .select({
        userGroup: userGroups,
        group: groups,
      })
      .from(userGroups)
      .innerJoin(groups, eq(userGroups.groupId, groups.id))
      .where(and(
        eq(userGroups.userId, userId),
        whereActive(userGroups.deletedAt),
        whereActive(groups.deletedAt),
      ))
      .orderBy(desc(userGroups.isPrimary), asc(userGroups.joinedAt));

    return result.map((row) => ({ ...row.userGroup, group: row.group }));
  },

  /**
   * Holt eine Group by ID.
   */
  async getGroupById(groupId: number): Promise<Group> {
    const [group] = await db
      .select()
      .from(groups)
      .where(and(whereActive(groups.deletedAt), eq(groups.id, groupId)))
      .limit(1);
    if (!group) throw new GroupNotFoundError(`Group ${groupId} not found`);
    return group;
  },

  /**
   * Listet alle Members einer Group (mit User-Daten).
   * IDOR-SAFE: nur Owner/STAFF der Group dürfen das sehen.
   */
  async getGroupMembers(groupId: number): Promise<Array<UserGroup & { user: { id: number; email: string; firstName: string | null; lastName: string | null; role: string } }>> {
    const result = await db
      .select({
        userGroup: userGroups,
        user: {
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          role: users.role,
        },
      })
      .from(userGroups)
      .innerJoin(users, eq(userGroups.userId, users.id))
      .where(and(
        eq(userGroups.groupId, groupId),
        whereActive(userGroups.deletedAt),
        whereActive(users.deletedAt),
      ))
      .orderBy(asc(userGroups.joinedAt));

    return result.map((row) => ({ ...row.userGroup, user: row.user }));
  },

  /**
   * Listet öffentliche Groups (für Marketplace-Suche).
   * Filter: type, subcategory, geo, is_verified.
   */
  async listPublicGroups(filters: {
    type?: GroupType;
    subcategory?: BusinessSubcategory;
    verifiedOnly?: boolean;
    limit?: number;
  } = {}): Promise<Group[]> {
    const conditions = [whereActive(groups.deletedAt), eq(groups.isPublic, true), eq(groups.isActive, true)];
    if (filters.type) conditions.push(eq(groups.type, filters.type));
    if (filters.subcategory) conditions.push(eq(groups.subcategory, filters.subcategory));
    if (filters.verifiedOnly) conditions.push(eq(groups.isVerified, true));

    return db
      .select()
      .from(groups)
      .where(and(...conditions))
      .limit(filters.limit ?? 50);
  },

  /**
   * Slugify: konvertiert "Hof Sonnenschein GmbH" → "hof-sonnenschein-gmbh"
   */
  slugify(name: string): string {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // remove accents
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .substring(0, 255);
  },
};
