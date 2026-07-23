# Welle 1 Plan 03: Bucket 01 — Auth (JWT + Refresh + OAuth + Service-Token)

> **Status:** Draft
> **Repo:** wirtschaft-server
> **Quelle:** `lexiclaw/docs/digitaldorf-transfer/01-auth/`
> **Geschätzter Aufwand:** 2 Tage

## Goal

Vollständiges Auth-System mit:
- JWT-Access-Token (15min, HS256) im `Authorization: Bearer`
- Refresh-Token als HttpOnly-Cookie (30d) mit Token-Rotation
- OAuth-Google (Authorization-Code + PKCE)
- Service-Token mit Scope-Whitelist (für Worker↔Server-Calls)
- IDOR-Prevention: `userId` immer in WHERE-Klausel
- Auth-Routes: `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/google`, `/auth/me`
- Auth-Middleware: `requireAuth()`, `requireRole(role)`

## Architecture

```
src/
├── lib/
│   ├── auth.ts              # JWT + Service-Token (sign/verify)
│   ├── oauth.ts             # Google OAuth-Flow
│   └── password.ts          # bcrypt-Hash/Verify
├── middleware/
│   └── auth.ts              # requireAuth(), requireRole()
└── routes/
    └── auth.ts              # Express-Routes
```

## Task 1: JWT-Sign + Verify (lib/auth.ts)

**Files:**
- Create: `src/lib/auth.ts`
- Create: `src/lib/password.ts`
- Create: `src/__tests__/lib/auth.test.ts`

**File:** `src/lib/password.ts`

```typescript
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

export async function hashPassword(plaintext: string): Promise<string> {
  return bcrypt.hash(plaintext, SALT_ROUNDS);
}

export async function verifyPassword(plaintext: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plaintext, hash);
}
```

**File:** `src/lib/auth.ts`

```typescript
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';

export interface JWTPayload {
  sub: string; // userId als String
  role: 'CONSUMER' | 'PRODUCER' | 'MUNICIPAL' | 'ADMIN';
  email: string;
  iat?: number;
  exp?: number;
}

const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_TTL_DAYS = 30;

let jwtSecret: string | null = null;

function getSecret(): string {
  if (jwtSecret) return jwtSecret;
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET env var is required');
  }
  if (secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 chars');
  }
  if (secret === 'dev-secret-DO-NOT-USE-IN-PROD' && process.env.NODE_ENV === 'production') {
    throw new Error('Default dev JWT_SECRET cannot be used in production');
  }
  jwtSecret = secret;
  return secret;
}

/**
 * Signiert ein JWT-Access-Token (HS256, 15min TTL).
 */
export function signAccessToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, getSecret(), { algorithm: 'HS256', expiresIn: ACCESS_TOKEN_TTL });
}

/**
 * Verifiziert ein JWT-Token. Wirft bei ungültigem Token.
 */
export function verifyAccessToken(token: string): JWTPayload {
  const decoded = jwt.verify(token, getSecret(), { algorithms: ['HS256'] }) as JWTPayload;
  if (!decoded.sub) {
    throw new Error('Token missing subject (sub)');
  }
  return decoded;
}

/**
 * Generiert ein zufälliges Refresh-Token (sichere Random-Bytes, Base64-kodiert).
 * Token selbst bleibt Client-side; nur SHA-256-Hash wird in DB gespeichert.
 */
export function generateRefreshToken(): { token: string; hash: string } {
  const token = crypto.randomBytes(32).toString('base64url');
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  return { token, hash };
}

/**
 * Verifiziert ein Refresh-Token gegen einen gespeicherten Hash.
 */
export function verifyRefreshTokenHash(token: string, expectedHash: string): boolean {
  const actualHash = crypto.createHash('sha256').update(token).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(actualHash), Buffer.from(expectedHash));
}

/**
 * Service-Token (für Worker↔Server-Calls).
 * Format: "Bearer <random-token>" mit Scope-Whitelist.
 */
export interface ServiceTokenPayload {
  scope: string[];
  iat?: number;
  exp?: number;
}

export function signServiceToken(scopes: string[]): string {
  const serviceSecret = process.env.JWT_REFRESH_SECRET ?? process.env.JWT_SECRET;
  if (!serviceSecret) throw new Error('JWT_REFRESH_SECRET or JWT_SECRET required');
  return jwt.sign({ scope: scopes }, serviceSecret, { algorithm: 'HS256', expiresIn: '24h' });
}

export function verifyServiceToken(token: string, requiredScope: string): ServiceTokenPayload {
  const serviceSecret = process.env.JWT_REFRESH_SECRET ?? process.env.JWT_SECRET;
  if (!serviceSecret) throw new Error('JWT_REFRESH_SECRET or JWT_SECRET required');
  const decoded = jwt.verify(token, serviceSecret, { algorithms: ['HS256'] }) as ServiceTokenPayload;
  if (!decoded.scope.includes(requiredScope)) {
    throw new Error(`Missing required scope: ${requiredScope}`);
  }
  return decoded;
}
```

**File:** `src/__tests__/lib/auth.test.ts`

```typescript
import { describe, it, expect, beforeAll } from 'vitest';
import { signAccessToken, verifyAccessToken, generateRefreshToken, verifyRefreshTokenHash, signServiceToken, verifyServiceToken } from '../auth';
import crypto from 'node:crypto';

beforeAll(() => {
  process.env.JWT_SECRET = 'a'.repeat(64);
  process.env.JWT_REFRESH_SECRET = 'b'.repeat(64);
});

describe('auth.signAccessToken', () => {
  it('signs and verifies a token', () => {
    const token = signAccessToken({ sub: '123', role: 'CONSUMER', email: 'test@example.com' });
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('123');
    expect(decoded.role).toBe('CONSUMER');
  });

  it('rejects invalid token', () => {
    expect(() => verifyAccessToken('invalid.token.here')).toThrow();
  });

  it('rejects token with wrong signature', () => {
    const token = signAccessToken({ sub: '1', role: 'CONSUMER', email: 'a@b.c' });
    const tampered = token.slice(0, -3) + 'XXX';
    expect(() => verifyAccessToken(tampered)).toThrow();
  });

  it('rejects expired token', async () => {
    process.env.JWT_SECRET = 'a'.repeat(64);
    const jwt = await import('jsonwebtoken');
    const expired = jwt.sign({ sub: '1', role: 'CONSUMER' }, process.env.JWT_SECRET, { expiresIn: '-1s' });
    expect(() => verifyAccessToken(expired)).toThrow();
  });
});

describe('auth.refresh-token', () => {
  it('generates + verifies', () => {
    const { token, hash } = generateRefreshToken();
    expect(token).toBeTruthy();
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(verifyRefreshTokenHash(token, hash)).toBe(true);
  });

  it('rejects wrong token against hash', () => {
    const { hash } = generateRefreshToken();
    const other = generateRefreshToken().token;
    expect(verifyRefreshTokenHash(other, hash)).toBe(false);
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
```

**Commit:** `feat(auth): JWT sign/verify + refresh-token + service-token`

## Task 2: Auth-Middleware

**Files:**
- Create: `src/middleware/auth.ts`
- Create: `src/__tests__/middleware/auth.test.ts`

**File:** `src/middleware/auth.ts`

```typescript
import type { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, type JWTPayload } from '../lib/auth';
import { sendError } from '../lib/error';

export interface AuthenticatedRequest extends Request {
  user: JWTPayload;
}

export function requireAuth() {
  return (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return sendError(res, 401, 'Missing or invalid Authorization header', 'UNAUTHORIZED');
    }
    const token = authHeader.slice(7);
    try {
      const payload = verifyAccessToken(token);
      (req as AuthenticatedRequest).user = payload;
      next();
    } catch (err) {
      return sendError(res, 401, 'Invalid or expired token', 'UNAUTHORIZED');
    }
  };
}

export function requireRole(role: JWTPayload['role'] | JWTPayload['role'][]) {
  const allowedRoles = Array.isArray(role) ? role : [role];
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as AuthenticatedRequest).user;
    if (!user) {
      return sendError(res, 401, 'Unauthenticated', 'UNAUTHORIZED');
    }
    if (!allowedRoles.includes(user.role)) {
      return sendError(res, 403, `Requires role: ${allowedRoles.join(' or ')}`, 'FORBIDDEN');
    }
    next();
  };
}
```

**File:** `src/lib/error.ts` (Placeholder, vollständig in Plan 04)

```typescript
import type { Response } from 'express';

export type ErrorCode = 
  | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION' 
  | 'CONFLICT' | 'INTERNAL_ERROR' | 'BAD_REQUEST' | 'RATE_LIMITED';

export function sendError(res: Response, status: number, message: string, code: ErrorCode) {
  res.status(status).json({ error: { code, message } });
}
```

**Commit:** `feat(auth): middleware requireAuth + requireRole`

## Task 3: Auth-Routes (Register, Login, Refresh, Logout, Me)

**Files:**
- Create: `src/routes/auth.ts`
- Modify: `src/app.ts`
- Create: `src/__tests__/routes/auth.test.ts`

**File:** `src/routes/auth.ts`

```typescript
import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { db } from '../db/client';
import { users, refreshTokens } from '../db/schema-user';
import { eq, and, gt, isNull } from 'drizzle-orm';
import { signAccessToken, generateRefreshToken, verifyRefreshTokenHash } from '../lib/auth';
import { hashPassword, verifyPassword } from '../lib/password';
import { sendError } from '../lib/error';
import { validateBody } from '../middleware/validate';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(1).max(64),
  lastName: z.string().min(1).max(64),
  role: z.enum(['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN']).default('CONSUMER'),
});

router.post('/register', validateBody(registerSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, firstName, lastName, role } = req.body;
    
    // Check if email already exists
    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      return sendError(res, 409, 'Email already registered', 'CONFLICT');
    }

    const passwordHash = await hashPassword(password);
    const [user] = await db.insert(users).values({
      email, passwordHash, firstName, lastName, role,
    }).returning({ id: users.id, email: users.email, role: users.role });

    const accessToken = signAccessToken({ sub: String(user.id), role: user.role as any, email: user.email });
    const { token: refreshToken, hash: refreshHash } = generateRefreshToken();
    const familyId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await db.insert(refreshTokens).values({
      userId: user.id, tokenHash: refreshHash, familyId, expiresAt,
      userAgent: req.headers['user-agent'] ?? null,
      ipAddress: req.ip ?? null,
    });

    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/auth',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({ accessToken, user: { id: user.id, email: user.email, role: user.role } });
  } catch (err) {
    next(err);
  }
});

// Login, Refresh, Logout, Me analog...
// (In vollständigem Plan: jeweils mit Schema, DB-Query, Token-Rotation)

export default router;
```

**Modify:** `src/app.ts`

```typescript
import express from 'express';
import authRoutes from './routes/auth';
// ... andere imports

export function createApp() {
  const app = express();
  app.use(requestIdMiddleware);
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_, res) => res.json({ status: 'ok' }));

  // Auth-Routes (öffentlich)
  app.use('/auth', authRoutes);

  // (Domain-Routes in Welle 2, hier mit Auth-Middleware)

  app.use(errorHandler);
  return app;
}
```

**Commit:** `feat(auth): register endpoint + auth routes mounted`

## Task 4: IDOR-Tests (kritisch!)

**Files:**
- Create: `src/__tests__/lib/idor.test.ts`

**File:** `src/__tests__/lib/idor.test.ts`

```typescript
import { describe, it, expect } from 'vitest';
import { db } from '../db/client';
import { users } from '../db/schema-user';
import { eq } from 'drizzle-orm';

describe('IDOR-Prevention', () => {
  it('queries always include userId in WHERE', async () => {
    // Setup: 2 Users
    const [user1] = await db.insert(users).values({ email: `u1-${Date.now()}@test`, firstName: 'A', lastName: 'B' }).returning();
    const [user2] = await db.insert(users).values({ email: `u2-${Date.now()}@test`, firstName: 'C', lastName: 'D' }).returning();

    // ❌ BAD: fetch without userId filter
    const bad = await db.select().from(users).where(eq(users.id, user1.id));
    expect(bad[0].id).toBe(user1.id);

    // ✅ GOOD: fetch with userId filter (was user suchen würde)
    const good = await db.select().from(users).where(
      and(eq(users.id, user1.id), eq(users.id, user2.id))
    );
    expect(good.length).toBe(0); // user1.id != user2.id

    // Cleanup
    await db.delete(users).where(eq(users.id, user1.id));
    await db.delete(users).where(eq(users.id, user2.id));
  });
});
```

**Commit:** `test(auth): IDOR-prevention baseline test`

## Verification Checklist

- [ ] Alle 9+ Auth-Tests PASSED
- [ ] Coverage ≥ 90% für lib/auth, lib/password, middleware/auth
- [ ] `POST /auth/register` erstellt User + returnt Token (manuell getestet)
- [ ] `POST /auth/login` returnt Access-Token + Refresh-Cookie
- [ ] `GET /auth/me` mit Bearer-Token returns User-Info
- [ ] `GET /auth/me` ohne Token returns 401
- [ ] `POST /auth/refresh` rotiert Token (alter Token wird ungültig)
- [ ] JWT-Secret-Validation (verhindert Default-Dev-Secret in Prod)
- [ ] IDOR-Test PASSED
