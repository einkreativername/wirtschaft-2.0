import { eq, and } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { users, producerProfiles, consumerProfiles, municipalProfiles, type User, type ProducerProfile, type ConsumerProfile, type MunicipalProfile } from '../../db/schema.js';
import { whereActive } from '../../db/softDelete.js';
import { UserNotFoundError, ProfileNotFoundError } from './errors.js';
import { logAudit } from '../admin/auditService.js';

/**
 * userService — User-CRUD + Profile-Loading.
 *
 * IDOR-SAFE: jede Query filtert explizit nach userId.
 * Wenn `requestingUserId !== requestedUserId` und nicht Admin, dann 403/IdorDeniedError.
 */

export interface UpdateUserInput {
  firstName?: string;
  lastName?: string;
  image?: string;
  language?: string;
  bio?: string;
  dorflifeAuraEnabled?: boolean;
  dorflifeAuraVisibility?: 'OPT_IN' | 'PUBLIC' | 'PRIVATE';
  dorflifeEmployeeId?: string | null;
}

async function getUserOrThrow(userId: number): Promise<User> {
  const [user] = await db
    .select()
    .from(users)
    .where(and(whereActive(users.deletedAt), eq(users.id, userId)))
    .limit(1);

  if (!user) {
    throw new UserNotFoundError(`User ${userId} not found`);
  }
  return user;
}

export const userService = {
  /**
   * Holt User by ID. IDOR-SAFE: requestingUserId muss übereinstimmen ODER Admin sein.
   */
  async getById(userId: number, requestingUserId: number, requestingUserRole: string): Promise<User> {
    if (userId !== requestingUserId && requestingUserRole !== 'ADMIN') {
      // IDOR-Denied
      throw new UserNotFoundError(`User ${userId} not found`); // 404 statt 403 (kein Existence-Leak)
    }
    return getUserOrThrow(userId);
  },

  /**
   * Updated User-Profile (firstName, lastName, image, language).
   * IDOR-SAFE: nur eigenes Profil updatebar (außer Admin).
   */
  async update(userId: number, requestingUserId: number, requestingUserRole: string, data: UpdateUserInput): Promise<User> {
    if (userId !== requestingUserId && requestingUserRole !== 'ADMIN') {
      throw new UserNotFoundError();
    }
    // Verify user exists + not deleted
    await getUserOrThrow(userId);

    // Whitelist Dorflife-Aura-Felder, damit nicht beliebige TS-Felder reingeschrieben werden
    const aura: Record<string, unknown> = {};
    if (data.dorflifeAuraEnabled !== undefined) aura.dorflifeAuraEnabled = data.dorflifeAuraEnabled;
    if (data.dorflifeAuraVisibility !== undefined) aura.dorflifeAuraVisibility = data.dorflifeAuraVisibility;
    if (data.dorflifeEmployeeId !== undefined) aura.dorflifeEmployeeId = data.dorflifeEmployeeId;

    const [updated] = await db
      .update(users)
      .set({
        firstName: data.firstName,
        lastName: data.lastName,
        image: data.image,
        language: data.language,
        bio: data.bio,
        ...aura,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();

    if (!updated) throw new UserNotFoundError();
    await logAudit({
      actorId: requestingUserId,
      action: 'user.self_update',
      targetType: 'user',
      targetId: userId,
      metadata: { fields: Object.keys(data) },
    });
    return updated;
  },

  /**
   * Soft-Delete User (deletedAt = NOW).
   * Welle 7: Wird durch DSGVO-Account-Löschung-Plan (Plan 11) ersetzt.
   */
  async softDelete(userId: number, requestingUserId: number, requestingUserRole: string): Promise<void> {
    if (userId !== requestingUserId && requestingUserRole !== 'ADMIN') {
      throw new UserNotFoundError();
    }
    await db
      .update(users)
      .set({ deletedAt: new Date(), isActive: false, updatedAt: new Date() })
      .where(eq(users.id, userId));
  },

  /**
   * Holt Producer-Profile by User-ID.
   * IDOR-SAFE: nur eigenes Profil ODER Admin.
   */
  async getProducerProfile(userId: number, requestingUserId: number, requestingUserRole: string): Promise<ProducerProfile> {
    if (userId !== requestingUserId && requestingUserRole !== 'ADMIN') {
      throw new ProfileNotFoundError();
    }
    const [profile] = await db
      .select()
      .from(producerProfiles)
      .where(and(whereActive(producerProfiles.deletedAt), eq(producerProfiles.userId, userId)))
      .limit(1);

    if (!profile) throw new ProfileNotFoundError(`No producer profile for user ${userId}`);
    return profile;
  },

  /**
   * Holt Consumer-Profile by User-ID.
   * IDOR-SAFE.
   */
  async getConsumerProfile(userId: number, requestingUserId: number, requestingUserRole: string): Promise<ConsumerProfile> {
    if (userId !== requestingUserId && requestingUserRole !== 'ADMIN') {
      throw new ProfileNotFoundError();
    }
    const [profile] = await db
      .select()
      .from(consumerProfiles)
      .where(and(whereActive(consumerProfiles.deletedAt), eq(consumerProfiles.userId, userId)))
      .limit(1);

    if (!profile) throw new ProfileNotFoundError(`No consumer profile for user ${userId}`);
    return profile;
  },

  /**
   * Holt Municipal-Profile by User-ID.
   * IDOR-SAFE.
   */
  async getMunicipalProfile(userId: number, requestingUserId: number, requestingUserRole: string): Promise<MunicipalProfile> {
    if (userId !== requestingUserId && requestingUserRole !== 'ADMIN') {
      throw new ProfileNotFoundError();
    }
    const [profile] = await db
      .select()
      .from(municipalProfiles)
      .where(and(whereActive(municipalProfiles.deletedAt), eq(municipalProfiles.userId, userId)))
      .limit(1);

    if (!profile) throw new ProfileNotFoundError(`No municipal profile for user ${userId}`);
    return profile;
  },

  /**
   * Email-Exists-Check (für Registration-Validation).
   * NICHT IDOR-relevant (kein User-Data-Leak).
   */
  async emailExists(email: string): Promise<boolean> {
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(whereActive(users.deletedAt), eq(users.email, email)))
      .limit(1);
    return !!existing;
  },
};
