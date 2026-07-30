/**
 * Pilot-Region-Service Tests (Welle 10 — Digital Dorflife)
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../../db/client.js';
import { users, pilotRegions, municipalProfiles } from '../../../db/schema.js';
import { eq } from 'drizzle-orm';
import {
  createPilotRegion,
  getPilotRegionForMuni,
  listPilotRegions,
  transitionPilotStatus,
  updatePilotRegion,
  softDeletePilotRegion,
} from '../pilotService.js';

let muniUserId: number;
let otherMuniUserId: number;
let pilotId: number;

beforeAll(async () => {
  const [m] = await db
    .insert(users)
    .values({
      email: `muni-pilot-${Date.now()}@test.local`,
      role: 'MUNICIPAL',
      firstName: 'Muni',
      lastName: 'Tester',
    })
    .returning();
  muniUserId = m.id;
  await db.insert(municipalProfiles).values({ userId: muniUserId, municipality: 'Testmuni' });

  const [o] = await db
    .insert(users)
    .values({
      email: `muni-other-${Date.now()}@test.local`,
      role: 'MUNICIPAL',
      firstName: 'Other',
      lastName: 'Tester',
    })
    .returning();
  otherMuniUserId = o.id;
  await db.insert(municipalProfiles).values({ userId: otherMuniUserId, municipality: 'Othermuni' });
});

afterAll(async () => {
  await db.delete(pilotRegions).where(eq(pilotRegions.municipalUserId, muniUserId));
  await db.delete(pilotRegions).where(eq(pilotRegions.municipalUserId, otherMuniUserId));
  await db.delete(municipalProfiles).where(eq(municipalProfiles.userId, muniUserId));
  await db.delete(municipalProfiles).where(eq(municipalProfiles.userId, otherMuniUserId));
  await db.delete(users).where(eq(users.id, muniUserId));
  await db.delete(users).where(eq(users.id, otherMuniUserId));
});

beforeEach(async () => {
  // Pilot zurücksetzen zwischen Tests
  await db.delete(pilotRegions).where(eq(pilotRegions.municipalUserId, muniUserId));
});

describe('createPilotRegion', () => {
  it('creates a pilot in PENDING status', async () => {
    const pilot = await createPilotRegion(
      {
        municipalUserId: muniUserId,
        name: 'Testdorf',
        slug: `testdorf-${Date.now()}`,
        state: 'BW',
        population: 1000,
      },
      muniUserId,
    );
    pilotId = pilot.id;
    expect(pilot.status).toBe('PENDING');
    expect(pilot.dataResidency).toBe(true);
    expect(pilot.offlineGuaranteeHours).toBe(48);
  });

  it('rejects invalid slugs', async () => {
    await expect(
      createPilotRegion(
        {
          municipalUserId: muniUserId,
          name: 'Bad',
          slug: 'INVALID UPPERCASE',
        },
        muniUserId,
      ),
    ).rejects.toThrow(/slug must be/);
  });

  it('rejects non-MUNICIPAL users', async () => {
    const [consumer] = await db
      .insert(users)
      .values({ email: `consumer-${Date.now()}@test.local`, role: 'CONSUMER' })
      .returning();
    try {
      await expect(
        createPilotRegion(
          { municipalUserId: consumer.id, name: 'Nope', slug: `nope-${Date.now()}` },
          muniUserId,
        ),
      ).rejects.toThrow(/not a MUNICIPAL user/);
    } finally {
      await db.delete(users).where(eq(users.id, consumer.id));
    }
  });
});

describe('transitionPilotStatus', () => {
  beforeEach(async () => {
    const pilot = await createPilotRegion(
      {
        municipalUserId: muniUserId,
        name: 'TransitionTest',
        slug: `tt-${Date.now()}`,
      },
      muniUserId,
    );
    pilotId = pilot.id;
  });

  it('walks PENDING → APPROVED → ACTIVE → ARCHIVED', async () => {
    const approved = await transitionPilotStatus(pilotId, 'APPROVED', muniUserId);
    expect(approved.status).toBe('APPROVED');
    expect(approved.approvedAt).toBeInstanceOf(Date);
    expect(approved.approvedBy).toBe(muniUserId);

    const active = await transitionPilotStatus(pilotId, 'ACTIVE', muniUserId);
    expect(active.status).toBe('ACTIVE');
    expect(active.goLiveAt).toBeInstanceOf(Date);

    const archived = await transitionPilotStatus(pilotId, 'ARCHIVED', muniUserId);
    expect(archived.status).toBe('ARCHIVED');
  });

  it('rejects invalid transitions', async () => {
    await expect(transitionPilotStatus(pilotId, 'ACTIVE', muniUserId)).rejects.toThrow(
      /Cannot transition/,
    );
  });
});

describe('getPilotRegionForMuni / listPilotRegions', () => {
  beforeEach(async () => {
    await createPilotRegion(
      { municipalUserId: muniUserId, name: 'ListTest', slug: `lt-${Date.now()}` },
      muniUserId,
    );
  });

  it('returns the pilot for the owning muni', async () => {
    const pilot = await getPilotRegionForMuni(muniUserId);
    expect(pilot).not.toBeNull();
    expect(pilot?.municipalUserId).toBe(muniUserId);
  });

  it('returns null for users without pilot', async () => {
    const pilot = await getPilotRegionForMuni(otherMuniUserId);
    expect(pilot).toBeNull();
  });

  it('lists pilots with optional filters', async () => {
    const all = await listPilotRegions();
    expect(all.length).toBeGreaterThanOrEqual(1);
    const pending = await listPilotRegions({ status: 'PENDING' });
    expect(pending.every((p) => p.status === 'PENDING')).toBe(true);
  });
});

describe('updatePilotRegion / softDeletePilotRegion', () => {
  let id: number;
  beforeEach(async () => {
    const p = await createPilotRegion(
      { municipalUserId: muniUserId, name: 'UpdateTest', slug: `ut-${Date.now()}` },
      muniUserId,
    );
    id = p.id;
  });

  it('updates fields', async () => {
    const updated = await updatePilotRegion(
      id,
      { population: 5000, notes: 'Updated' },
      muniUserId,
    );
    expect(updated.population).toBe(5000);
    expect(updated.notes).toBe('Updated');
  });

  it('soft-deletes the pilot', async () => {
    await softDeletePilotRegion(id, muniUserId);
    const found = await getPilotRegionForMuni(muniUserId);
    expect(found).toBeNull();
  });
});
