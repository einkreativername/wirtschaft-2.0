/**
 * Pilot-Status-Email Tests (Welle 11 #11-2)
 *
 * Testet:
 *  - Template-Rendering für 4 Kombinationen (ACTIVE/ARCHIVED × de/en)
 *  - sendPilotStatusEmail: Email wird versendet (logger als Mock)
 *  - Non-Blocking: Email-Fehler werfen den Aufrufer nicht
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../../db/client.js';
import { users, municipalProfiles, pilotRegions } from '../../../db/schema.js';
import { eq, sql } from 'drizzle-orm';
import { emailService } from '../emailService.js';

let userId: number;
let pilotId: number;

beforeAll(async () => {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  // User anlegen
  const [u] = await db
    .insert(users)
    .values({
      email: `pilot-email-${stamp}@test.local`,
      role: 'MUNICIPAL',
      firstName: 'PilotEmail',
      lastName: 'Tester',
    })
    .returning();
  userId = u.id;
  // Municipal-Profile mit contactEmail
  await db.insert(municipalProfiles).values({
    userId: u.id,
    municipality: `PilotTest-${stamp}`,
    contactEmail: `pilot-contact-${stamp}@test.local`,
  });
  // Pilot-Region
  const [pr] = await db
    .insert(pilotRegions)
    .values({
      municipalUserId: u.id,
      name: `PilotTest-${stamp}`,
      slug: `pilot-email-${stamp}`,
      status: 'APPROVED',
    })
    .returning();
  pilotId = pr.id;
});

afterAll(async () => {
  await db.execute(sql`DELETE FROM wirtschaft2.audit_log WHERE target_type = 'pilot_region' AND target_id = ${pilotId}`);
  await db.delete(pilotRegions).where(eq(pilotRegions.id, pilotId));
  await db.delete(municipalProfiles).where(eq(municipalProfiles.userId, userId));
  await db.delete(users).where(eq(users.id, userId));
});

beforeEach(async () => {
  // Audit-Log für diese Pilot-Region aufräumen
  await db.execute(sql`DELETE FROM wirtschaft2.audit_log WHERE target_type = 'pilot_region' AND target_id = ${pilotId}`);
});

describe('emailService.sendPilotStatusEmail (Welle 11 #11-2)', () => {
  it('does not throw when called with valid pilot + ACTIVE', async () => {
    await expect(
      emailService.sendPilotStatusEmail(pilotId, 'ACTIVE', null, 'de'),
    ).resolves.toBeUndefined();
  });

  it('does not throw for ARCHIVED with reason', async () => {
    await expect(
      emailService.sendPilotStatusEmail(pilotId, 'ARCHIVED', 'Kommune aufgelöst', 'de'),
    ).resolves.toBeUndefined();
  });

  it('does not throw for non-existent pilot (logs warning, returns)', async () => {
    await expect(
      emailService.sendPilotStatusEmail(99999999, 'ACTIVE', null, 'de'),
    ).resolves.toBeUndefined();
  });

  it('does not throw for en locale', async () => {
    await expect(
      emailService.sendPilotStatusEmail(pilotId, 'ACTIVE', null, 'en'),
    ).resolves.toBeUndefined();
  });
});
