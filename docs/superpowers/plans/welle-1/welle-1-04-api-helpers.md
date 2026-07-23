# Welle 1 Plan 04: Bucket 06 — API-Helpers (Zod, sendError, requestId, rate-limit)

> **Status:** Draft
> **Repo:** wirtschaft-server
> **Quelle:** `lexiclaw/docs/digitaldorf-transfer/06-api-helpers/`
> **Geschätzter Aufwand:** 1 Tag

## Goal

Express-Standard-Helpers:
- `validateBody(schema)` / `validateQuery(schema)` — Zod-strict-Middleware
- `sendError(res, status, message, code)` + ErrorCode-Enum
- `requestId` Middleware
- `rateLimiter` (auth-specific + global + per-key)
- Logger (pino + pino-http)

## Task 1: error.ts (sendError + ErrorCode)

**File:** `src/lib/error.ts` (vollständig)

```typescript
import type { Response } from 'express';

export type ErrorCode =
  | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION'
  | 'CONFLICT' | 'INTERNAL_ERROR' | 'BAD_REQUEST' | 'RATE_LIMITED'
  | 'UNPROCESSABLE_ENTITY' | 'NOT_IMPLEMENTED' | 'SERVICE_UNAVAILABLE';

export function sendError(res: Response, status: number, message: string, code: ErrorCode) {
  return res.status(status).json({ error: { code, message } });
}

export class AppError extends Error {
  constructor(
    public status: number,
    public code: ErrorCode,
    message: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
  }
}
```

**Test:** `src/__tests__/lib/error.test.ts`

```typescript
import { describe, it, expect } from 'vitest';
import { sendError, AppError } from '../error';

describe('sendError', () => {
  it('sends status + error envelope', () => {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() } as any;
    sendError(res, 404, 'Not found', 'NOT_FOUND');
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: { code: 'NOT_FOUND', message: 'Not found' } });
  });
});

describe('AppError', () => {
  it('extends Error with status, code, details', () => {
    const err = new AppError(400, 'VALIDATION', 'Invalid input', { field: 'email' });
    expect(err.status).toBe(400);
    expect(err.code).toBe('VALIDATION');
    expect(err.details).toEqual({ field: 'email' });
  });
});
```

**Commit:** `feat(errors): sendError + AppError + ErrorCode enum`

## Task 2: validate.ts (Zod-Middleware)

**File:** `src/middleware/validate.ts`

```typescript
import type { Request, Response, NextFunction } from 'express';
import { z, type ZodSchema } from 'zod';
import { sendError } from '../lib/error';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return sendError(res, 400, 'Invalid request body', 'VALIDATION');
    }
    req.body = result.data;
    next();
  };
}

export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return sendError(res, 400, 'Invalid query parameters', 'VALIDATION');
    }
    (req as any).validatedQuery = result.data;
    next();
  };
}
```

**Test:** `src/__tests__/middleware/validate.test.ts`

```typescript
import { describe, it, expect, vi } from 'vitest';
import { z } from 'zod';
import { validateBody } from '../validate';

describe('validateBody', () => {
  it('passes valid body', () => {
    const schema = z.object({ name: z.string() });
    const middleware = validateBody(schema);
    const req: any = { body: { name: 'Alice' } };
    const res: any = {};
    const next = vi.fn();
    middleware(req, res, next);
    expect(next).toHaveBeenCalled();
    expect(req.body).toEqual({ name: 'Alice' });
  });

  it('rejects invalid body with 400', () => {
    const schema = z.object({ name: z.string() });
    const middleware = validateBody(schema);
    const req: any = { body: { name: 123 } };
    const res: any = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();
    middleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: { code: 'VALIDATION', message: expect.any(String) } });
    expect(next).not.toHaveBeenCalled();
  });
});
```

**Commit:** `feat(validate): Zod-strict validateBody + validateQuery middleware`

## Task 3: rateLimiter (Bucket 06 Pattern)

**File:** `src/middleware/rateLimiter.ts`

```typescript
import rateLimit from 'express-rate-limit';

export const globalRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip ?? 'unknown',
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 login attempts per 15min
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip ?? 'unknown',
  skipSuccessfulRequests: true,
});
```

**Commit:** `feat(rate-limit): global + auth-specific rate limiter`

## Task 4: logger.ts (pino)

**File:** `src/lib/logger.ts`

```typescript
import pino from 'pino';

const LOG_LEVEL = process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'production' ? 'info' : 'debug');

export const logger = pino({
  level: LOG_LEVEL,
  base: { service: 'wirtschaft-server' },
  redact: {
    paths: ['*.password', '*.token', '*.refresh_token', '*.authorization', 'req.headers.authorization', 'req.headers.cookie'],
    censor: '[REDACTED]',
  },
  formatters: {
    level: (label) => ({ level: label }),
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});
```

**Commit:** `feat(logger): pino structured logger with secret redaction`

## Verification Checklist

- [ ] `validateBody` mit valid Schema → next() aufgerufen
- [ ] `validateBody` mit invalid Schema → 400 + VALIDATION-Envelope
- [ ] `sendError` returns `{ error: { code, message } }`
- [ ] `rateLimiter` blockiert nach 5 Login-Versuchen
- [ ] `logger` redactet `password` und `token` Felder
- [ ] Alle Tests PASSED, Coverage ≥ 85%
