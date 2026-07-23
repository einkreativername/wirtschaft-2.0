import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { eq } from 'drizzle-orm';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

const { db } = await import('../../../db/client.js');
const { users, refreshTokens, producerProfiles, consumerProfiles, municipalProfiles } = await import('../../../db/schema.js');
const { userService } = await import('../userService.js');
const { UserNotFoundError, ProfileNotFoundError } = await import('../errors.js');

async function cleanupTestUsers() {
  await db.delete(refreshTokens);
  await db.delete(producerProfiles).where(eq(producerProfiles.userId, 999001));
  await db.delete(consumerProfiles).where(eq(consumerProfiles.userId, 999001));
  await db.delete(municipalProfiles).where(eq(municipalProfiles.userId, 999001));
  await db.delete(producerProfiles).where(eq(producerProfiles.userId, 999002));
  await db.delete(users).where(eq(users.id, 999001));
  await db.delete(users).where(eq(users.id, 999002));
}

describe('userService.getById (IDOR-safe)', () => {
  beforeEach(async () => {
    await cleanupTestUsers();
    // User 1 (Owner)
    await db.insert(users).values({
      id: 999001,
      email: 'user-service-test1@wirtschaft.local',
      firstName: 'Owner',
      lastName: 'User',
    });
    // User 2 (Other)
    await db.insert(users).values({
      id: 999002,
      email: 'user-service-test2@wirtschaft.local',
      firstName: 'Other',
      lastName: 'User',
    });
  });

  afterAll(async () => {
    await cleanupTestUsers();
  });

  it('returns own user data when requestingUserId === userId', async () => {
    const user = await userService.getById(999001, 999001, 'CONSUMER');
    expect(user.email).toBe('user-service-test1@wirtschaft.local');
  });

  it('rejects when requestingUserId !== userId (IDOR)', async () => {
    await expect(
      userService.getById(999002, 999001, 'CONSUMER'),
    ).rejects.toThrow(UserNotFoundError);
  });

  it('allows ADMIN to fetch any user', async () => {
    const user = await userService.getById(999002, 999001, 'ADMIN');
    expect(user.email).toBe('user-service-test2@wirtschaft.local');
  });
});

describe('userService.update (IDOR-safe)', () => {
  beforeEach(async () => {
    await cleanupTestUsers();
    await db.insert(users).values({
      id: 999001,
      email: 'user-update1@wirtschaft.local',
      firstName: 'Old',
      lastName: 'Name',
    });
  });

  afterAll(async () => {
    await cleanupTestUsers();
  });

  it('updates own profile', async () => {
    const updated = await userService.update(999001, 999001, 'CONSUMER', {
      firstName: 'New',
      lastName: 'Name',
    });
    expect(updated.firstName).toBe('New');
  });

  it('rejects update on other user (IDOR)', async () => {
    await expect(
      userService.update(999002, 999001, 'CONSUMER', { firstName: 'Hack' }),
    ).rejects.toThrow(UserNotFoundError);
  });
});

describe('userService.emailExists', () => {
  beforeEach(async () => {
    await cleanupTestUsers();
    await db.insert(users).values({
      id: 999001,
      email: 'email-exists@wirtschaft.local',
    });
  });

  afterAll(async () => {
    await cleanupTestUsers();
  });

  it('returns true for existing email', async () => {
    expect(await userService.emailExists('email-exists@wirtschaft.local')).toBe(true);
  });

  it('returns false for non-existing email', async () => {
    expect(await userService.emailExists('does-not-exist@wirtschaft.local')).toBe(false);
  });
});

describe('userService.getProducerProfile', () => {
  beforeEach(async () => {
    await cleanupTestUsers();
    await db.insert(users).values({ id: 999001, email: 'producer-test@wirtschaft.local' });
    await db.insert(producerProfiles).values({
      userId: 999001,
      businessName: 'Hof Sonnenschein',
      city: 'Demmin',
    });
  });

  afterAll(async () => {
    await cleanupTestUsers();
  });

  it('returns profile for owner', async () => {
    const profile = await userService.getProducerProfile(999001, 999001, 'PRODUCER');
    expect(profile.businessName).toBe('Hof Sonnenschein');
  });

  it('rejects for other user (IDOR)', async () => {
    await expect(
      userService.getProducerProfile(999001, 999002, 'PRODUCER'),
    ).rejects.toThrow(ProfileNotFoundError);
  });

  it('ADMIN can fetch any profile', async () => {
    const profile = await userService.getProducerProfile(999001, 999002, 'ADMIN');
    expect(profile.businessName).toBe('Hof Sonnenschein');
  });
});
