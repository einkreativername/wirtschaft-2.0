import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import jwt from 'jsonwebtoken';
import {
  signAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  verifyRefreshTokenHash,
  signServiceToken,
  verifyServiceToken,
} from '../../lib/auth.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';

const ORIGINAL_JWT_SECRET = process.env.JWT_SECRET;
const ORIGINAL_JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET;
const ORIGINAL_JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;

beforeAll(() => {
  process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'a'.repeat(64);
  process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? 'b'.repeat(64);
});

afterEach(() => {
  if (ORIGINAL_JWT_SECRET === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = ORIGINAL_JWT_SECRET;
  if (ORIGINAL_JWT_ACCESS_SECRET === undefined) delete process.env.JWT_ACCESS_SECRET;
  else process.env.JWT_ACCESS_SECRET = ORIGINAL_JWT_ACCESS_SECRET;
  if (ORIGINAL_JWT_REFRESH_SECRET === undefined) delete process.env.JWT_REFRESH_SECRET;
  else process.env.JWT_REFRESH_SECRET = ORIGINAL_JWT_REFRESH_SECRET;
});

describe('auth.jwt secret resolution', () => {
  it('prefers JWT_SECRET over JWT_ACCESS_SECRET', () => {
    process.env.JWT_SECRET = 'a'.repeat(64);
    process.env.JWT_ACCESS_SECRET = 'c'.repeat(64);
    const token = signAccessToken({ sub: '9', role: 'CONSUMER', email: 'a@b.c' });
    expect(jwt.verify(token, 'a'.repeat(64))).toMatchObject({ sub: '9' });
    expect(() => jwt.verify(token, 'c'.repeat(64))).toThrow();
  });

  it('falls back to JWT_ACCESS_SECRET when JWT_SECRET is unset', () => {
    delete process.env.JWT_SECRET;
    process.env.JWT_ACCESS_SECRET = 'c'.repeat(64);
    const token = signAccessToken({ sub: '9', role: 'CONSUMER', email: 'a@b.c' });
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('9');
    expect(jwt.verify(token, 'c'.repeat(64))).toMatchObject({ sub: '9' });
  });

  it('treats an empty JWT_SECRET as unset and uses JWT_ACCESS_SECRET', () => {
    process.env.JWT_SECRET = '';
    process.env.JWT_ACCESS_SECRET = 'd'.repeat(64);
    const token = signAccessToken({ sub: '4', role: 'ADMIN', email: 'a@b.c' });
    expect(jwt.verify(token, 'd'.repeat(64))).toMatchObject({ sub: '4' });
  });

  it('signs service tokens with JWT_ACCESS_SECRET when refresh and JWT_SECRET are unset', () => {
    delete process.env.JWT_SECRET;
    delete process.env.JWT_REFRESH_SECRET;
    process.env.JWT_ACCESS_SECRET = 'e'.repeat(64);
    const token = signServiceToken(['health-probe']);
    expect(verifyServiceToken(token, 'health-probe').scope).toContain('health-probe');
    expect(jwt.verify(token, 'e'.repeat(64))).toMatchObject({ scope: ['health-probe'] });
  });

  it('rejects a too-short JWT_ACCESS_SECRET fallback', () => {
    delete process.env.JWT_SECRET;
    process.env.JWT_ACCESS_SECRET = 'short';
    expect(() => signAccessToken({ sub: '1', role: 'CONSUMER', email: 'a@b.c' })).toThrow(
      /at least 32 chars/,
    );
  });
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
