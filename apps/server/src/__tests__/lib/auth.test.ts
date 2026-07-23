import { describe, it, expect, beforeAll } from 'vitest';
import {
  signAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  verifyRefreshTokenHash,
  signServiceToken,
  verifyServiceToken,
} from '../../lib/auth.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';

beforeAll(() => {
  process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'a'.repeat(64);
  process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? 'b'.repeat(64);
});

describe('auth.signAccessToken', () => {
  it('signs and verifies a token', () => {
    const token = signAccessToken({ sub: '123', role: 'CONSUMER', email: 'test@example.com' });
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('123');
    expect(decoded.role).toBe('CONSUMER');
    expect(decoded.email).toBe('test@example.com');
  });

  it('rejects invalid token', () => {
    expect(() => verifyAccessToken('invalid.token.here')).toThrow();
  });

  it('rejects token with wrong signature', () => {
    const token = signAccessToken({ sub: '1', role: 'CONSUMER', email: 'a@b.c' });
    const tampered = token.slice(0, -3) + 'XXX';
    expect(() => verifyAccessToken(tampered)).toThrow();
  });
});

describe('auth.refresh-token', () => {
  it('generates + verifies', () => {
    const { token, hash } = generateRefreshToken();
    expect(token).toBeTruthy();
    expect(token.length).toBeGreaterThan(20);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(verifyRefreshTokenHash(token, hash)).toBe(true);
  });

  it('rejects wrong token against hash', () => {
    const { hash } = generateRefreshToken();
    const other = generateRefreshToken().token;
    expect(verifyRefreshTokenHash(other, hash)).toBe(false);
  });

  it('generates unique tokens', () => {
    const a = generateRefreshToken();
    const b = generateRefreshToken();
    expect(a.token).not.toBe(b.token);
    expect(a.hash).not.toBe(b.hash);
  });
});

describe('auth.service-token', () => {
  it('signs + verifies with scope', () => {
    const token = signServiceToken(['stripe-webhook', 'health-probe']);
    const decoded = verifyServiceToken(token, 'stripe-webhook');
    expect(decoded.scope).toContain('stripe-webhook');
  });

  it('rejects token without required scope', () => {
    const token = signServiceToken(['health-probe']);
    expect(() => verifyServiceToken(token, 'stripe-webhook')).toThrow(/Missing required scope/);
  });
});

describe('password.hashPassword + verifyPassword', () => {
  it('hashes + verifies a password', async () => {
    const hash = await hashPassword('mySecret123!');
    expect(hash).toBeTruthy();
    expect(hash).not.toBe('mySecret123!');
    expect(hash.length).toBeGreaterThan(40);
    expect(await verifyPassword('mySecret123!', hash)).toBe(true);
  });

  it('rejects wrong password', async () => {
    const hash = await hashPassword('correctPassword');
    expect(await verifyPassword('wrongPassword', hash)).toBe(false);
  });
});
