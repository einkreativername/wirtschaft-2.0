/**
 * Municipal-Profile-Service Tests (Welle 10)
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../../db/client.js';
import { users, municipalProfiles } from '../../../db/schema.js';
import { eq } from 'drizzle-orm';
import {
  ensureMunicipalProfileForUser,
  getMunicipalProfileForUser,
  updateMunicipalProfile,
  validateZipCode,
} from '../municipalProfileService.js';

let muniUserId: number;

beforeAll(async () => {
  const [u] = await db
    .insert(users)
    .values({
      email: `muni-prof-${Date.now()}@test.local`,
      role: 'MUNICIPAL',
      firstName: 'Muni',
      lastName: 'Profile',
    })
    .returning();
  muniUserId = u.id;
});

afterAll(async () => {
  await db.delete(municipalProfiles).where(eq(municipalProfiles.userId, muniUserId));
  await db.delete(users).where(eq(users.id, muniUserId));
});

beforeEach(async () => {
  await db.delete(municipalProfiles).where(eq(municipalProfiles.userId, muniUserId));
});

describe('ensureMunicipalProfileForUser', () => {
  it('creates a new profile when none exists', async () => {
    const profile = await ensureMunicipalProfileForUser(muniUserId, {
      municipality: 'Testmuni',
    });
    expect(profile.userId).toBe(muniUserId);
    expect(profile.municipality).toBe('Testmuni');
  });

  it('returns existing profile idempotently', async () => {
    const first = await ensureMunicipalProfileForUser(muniUserId);
    const second = await ensureMunicipalProfileForUser(muniUserId);
    expect(first.id).toBe(second.id);
  });
});

describe('getMunicipalProfileForUser', () => {
  it('returns null when no profile', async () => {
    const profile = await getMunicipalProfileForUser(muniUserId);
    expect(profile).toBeNull();
  });

  it('returns the profile when present', async () => {
    await ensureMunicipalProfileForUser(muniUserId, { municipality: 'Konstanz' });
    const profile = await getMunicipalProfileForUser(muniUserId);
    expect(profile?.municipality).toBe('Konstanz');
  });
});

describe('updateMunicipalProfile', () => {
  it('updates fields', async () => {
    await ensureMunicipalProfileForUser(muniUserId, { municipality: 'Start' });
    const updated = await updateMunicipalProfile(
      muniUserId,
      {
        municipality: 'Konstanz',
        district: 'Konstanz',
        contactPerson: 'Frau Müller',
        serviceZipCodes: ['78462', '78464'],
      },
      muniUserId,
    );
    expect(updated.municipality).toBe('Konstanz');
    expect(updated.district).toBe('Konstanz');
    expect(updated.contactPerson).toBe('Frau Müller');
    expect(updated.serviceZipCodes).toEqual(['78462', '78464']);
  });

  it('creates profile on first update if missing', async () => {
    const profile = await updateMunicipalProfile(
      muniUserId,
      { municipality: 'Konstanz', department: 'Wirtschaftsförderung' },
      muniUserId,
    );
    expect(profile.municipality).toBe('Konstanz');
    expect(profile.department).toBe('Wirtschaftsförderung');
  });
});

describe('validateZipCode', () => {
  it('accepts valid 5-digit codes', () => {
    expect(validateZipCode('78462')).toBe(true);
    expect(validateZipCode('10115')).toBe(true);
  });
  it('rejects invalid codes', () => {
    expect(validateZipCode('1234')).toBe(false);
    expect(validateZipCode('abcde')).toBe(false);
    expect(validateZipCode('123456')).toBe(false);
    expect(validateZipCode('')).toBe(false);
  });
});
