/**
 * Municipal-Profile-Service (Welle 10)
 *
 * Verwaltet das municipal_profiles-Record eines MUNICIPAL-Users.
 * Department, Phone, Service-Area-Geometrie, etc.
 */
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { municipalProfiles, type MunicipalProfile } from '../../db/schema.js';
import { NotFoundError, BadRequestError } from '../../lib/error.js';
import { logger } from '../../lib/logger.js';
import { logAudit } from '../admin/auditService.js';

export interface UpdateMunicipalProfileInput {
  municipality?: string;
  municipalityCode?: string | null;
  district?: string | null;
  state?: string | null;
  contactPerson?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  phoneOffice?: string | null;
  department?: string | null;
  serviceZipCodes?: string[] | null;
  serviceAreaGeo?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
  [key: string]: unknown;
}

export async function getMunicipalProfileForUser(
  userId: number,
): Promise<MunicipalProfile | null> {
  const [row] = await db
    .select()
    .from(municipalProfiles)
    .where(and(eq(municipalProfiles.userId, userId), isNull(municipalProfiles.deletedAt)))
    .limit(1);
  return row ?? null;
}

export async function ensureMunicipalProfileForUser(
  userId: number,
  defaults?: Partial<UpdateMunicipalProfileInput>,
): Promise<MunicipalProfile> {
  const existing = await getMunicipalProfileForUser(userId);
  if (existing) return existing;
  const [row] = await db
    .insert(municipalProfiles)
    .values({
      userId,
      municipality: defaults?.municipality ?? 'Musterregion',
      municipalityCode: defaults?.municipalityCode ?? null,
      district: defaults?.district ?? null,
      state: defaults?.state ?? null,
      contactPerson: defaults?.contactPerson ?? null,
      contactEmail: defaults?.contactEmail ?? null,
      contactPhone: defaults?.contactPhone ?? null,
      phoneOffice: defaults?.phoneOffice ?? null,
      department: defaults?.department ?? null,
      serviceZipCodes: defaults?.serviceZipCodes ?? null,
      serviceAreaGeo: defaults?.serviceAreaGeo ?? null,
    })
    .returning();
  if (!row) throw new Error('failed to create municipal profile');
  return row;
}

export async function updateMunicipalProfile(
  userId: number,
  input: UpdateMunicipalProfileInput,
  actorId: number,
): Promise<MunicipalProfile> {
  // Ensure profile exists first (idempotent for first edit)
  await ensureMunicipalProfileForUser(userId);

  const [row] = await db
    .update(municipalProfiles)
    .set({ ...input, updatedAt: new Date() })
    .where(and(eq(municipalProfiles.userId, userId), isNull(municipalProfiles.deletedAt)))
    .returning();
  if (!row) throw new NotFoundError(`Municipal profile for user ${userId} not found`);

  await logAudit({
    actorId,
    action: 'municipal_profile.update',
    targetType: 'municipal_profile',
    targetId: row.id,
    metadata: input,
  });
  logger.info({ actorId, userId, fields: Object.keys(input) }, 'municipal profile updated');
  return row;
}

export async function softDeleteMunicipalProfile(
  userId: number,
  actorId: number,
): Promise<void> {
  const [row] = await db
    .update(municipalProfiles)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(municipalProfiles.userId, userId), isNull(municipalProfiles.deletedAt)))
    .returning();
  if (!row) throw new NotFoundError(`Municipal profile for user ${userId} not found`);
  await logAudit({
    actorId,
    action: 'municipal_profile.delete',
    targetType: 'municipal_profile',
    targetId: row.id,
  });
}

export function validateZipCode(code: string): boolean {
  return /^\d{5}$/.test(code.trim());
}

export function assertMunicipalRole(role: string | undefined): void {
  if (role !== 'MUNICIPAL' && role !== 'ADMIN') {
    throw new BadRequestError('Only MUNICIPAL or ADMIN users can edit municipal profile');
  }
}
