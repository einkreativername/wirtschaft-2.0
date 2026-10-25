/**
 * demoService.ts (W13-4) — Demo-User-Verwaltung.
 *
 * createOrGetDemoUser() — idempotente Erstellung des Demo-Users.
 * Wird vom POST /api/auth/demo-login Endpoint aufgerufen.
 *
 * Wichtig:
 * - Demo-User hat Multi-Roles ['CONSUMER', 'PRODUCER', 'ADMIN', 'MUNICIPAL']
 *   damit alle Perspektiven gezeigt werden können
 * - onboarded=true (kein Onboarding-Flow)
 * - Kein Passwort-Hash (Login via Demo-Endpoint only)
 * - Soft-Delete-safe: deletedAt wird auf NULL erzwungen, falls reaktiviert
 *
 * Spec: docs/superpowers/plans/welle-13/welle-13-04-onboarding-demo.md
 */

import { eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { users } from '../../db/schema.js';
import { sql } from 'drizzle-orm';

export const DEMO_USER_EMAIL = 'demo@wirtschaft.local';
const DEMO_USER_ROLES = ['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN'] as const;

export async function createOrGetDemoUser(): Promise<{
  id: number;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  roles: string[];
  onboarded: boolean;
}> {
  // 1. Try find
  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.email, DEMO_USER_EMAIL))
    .limit(1);

  if (existing) {
    // Ensure onboarded + multi-roles + active (reaktiviere falls soft-deleted)
    if (!existing.onboarded || !existing.isActive || existing.deletedAt !== null) {
      await db
        .update(users)
        .set({
          onboarded: true,
          isActive: true,
          deletedAt: null,
          roles: sql`ARRAY['CONSUMER','PRODUCER','MUNICIPAL','ADMIN']::varchar[]`,
          lastLoginAt: new Date(),
        })
        .where(eq(users.id, existing.id));
    } else {
      // Just update lastLoginAt
      await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, existing.id));
    }
    return {
      id: existing.id,
      email: existing.email,
      firstName: existing.firstName,
      lastName: existing.lastName,
      role: existing.role,
      roles: DEMO_USER_ROLES as unknown as string[],
      onboarded: true,
    };
  }

  // 2. Create new
  const [created] = await db
    .insert(users)
    .values({
      email: DEMO_USER_EMAIL,
      firstName: 'Demo',
      lastName: 'Nutzer',
      role: 'CONSUMER', // primary role
      roles: DEMO_USER_ROLES as unknown as string[],
      onboarded: true,
      isActive: true,
      emailVerified: true,
      emailVerifiedAt: new Date(),
    })
    .returning();

  if (!created) {
    throw new Error('Failed to create demo user');
  }

  return {
    id: created.id,
    email: created.email,
    firstName: created.firstName,
    lastName: created.lastName,
    role: created.role,
    roles: DEMO_USER_ROLES as unknown as string[],
    onboarded: true,
  };
}
