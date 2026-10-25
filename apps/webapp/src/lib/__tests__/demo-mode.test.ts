import { describe, it, expect } from 'vitest';
import { isDemoUser, DEMO_USER_EMAIL } from '../demo-mode';

describe('isDemoUser (W13-4)', () => {
  it('returns true for user with demo email', () => {
    expect(isDemoUser({ email: DEMO_USER_EMAIL })).toBe(true);
  });

  it('matches case-insensitively', () => {
    expect(isDemoUser({ email: 'Demo@Wirtschaft.local' })).toBe(true);
    expect(isDemoUser({ email: 'DEMO@WIRTSCHAFT.LOCAL' })).toBe(true);
  });

  it('returns false for null user', () => {
    expect(isDemoUser(null)).toBe(false);
    expect(isDemoUser(undefined)).toBe(false);
  });

  it('returns false for user without email', () => {
    expect(isDemoUser({})).toBe(false);
    expect(isDemoUser({ email: null })).toBe(false);
    expect(isDemoUser({ email: '' })).toBe(false);
  });

  it('returns false for non-demo user', () => {
    expect(isDemoUser({ email: 'test@wirtschaft.local' })).toBe(false);
  });
});
