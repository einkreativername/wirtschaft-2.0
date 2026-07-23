# Welle 2 Plan 06: Modul marketing (Beta-Signup)

> **Status:** Draft | **Repo:** wirtschaft-server | **Aufwand:** 1 Tag
> **Spec:** `docs/superpowers/specs/welle-2/README.md` (Modul 6)

## Goal

`marketing`-Modul: Beta-Signup-Endpoint mit Zod-Validation, Rate-Limit (3/min/IP), Honeypot, GDPR-Compliance.

## Architecture

```
src/modules/marketing/
├── betaSignupService.ts
├── errors.ts
└── __tests__/
```

## Task 1: Schema + Migration

**Files:**
- Create: `src/db/schema-marketing.ts`
- Create: `migrations/0017_beta_signups.sql`

**Schema:**
```typescript
export const betaSignups = pgTable('beta_signups', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  email: citext('email').notNull().unique(), // case-insensitive
  name: varchar('name', { length: 80 }),
  salutation: varchar('salutation', { length: 16 }), // 'frau' | 'herr' | 'divers' | ''
  pageUrl: text('page_url'),
  userAgent: text('user_agent'),
  ipAddress: varchar('ip_address', { length: 64 }),
  status: varchar('status', { length: 32 }).notNull().default('PENDING'),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
```

## Task 2: betaSignupService

**Files:**
- Create: `src/modules/marketing/betaSignupService.ts`
- Create: `src/modules/marketing/__tests__/betaSignupService.test.ts`

**betaSignupService.ts (Skizze):**
```typescript
import { z } from 'zod';

const BetaSignupSchema = z.object({
  email: z.string().email().min(5).max(254).transform(v => v.trim().toLowerCase()),
  name: z.string().max(80).optional().transform(v => v?.trim()),
  salutation: z.enum(['', 'frau', 'herr', 'divers']).optional().default(''),
  timestamp: z.string().datetime(),
  pageUrl: z.string().url().optional(),
  userAgent: z.string().max(500).optional(),
  // Honeypot field (must be empty)
  website: z.string().max(0).optional(),
});

export const betaSignupService = {
  async signUp(input: z.infer<typeof BetaSignupSchema>, meta: { ip: string; userAgent?: string }) {
    // 1. Zod-Validate (TBD: wird in Middleware gemacht)
    // 2. Honeypot check: if input.website → silently return success (don't tip off spam bots)
    if (input.website && input.website.length > 0) {
      return { success: true }; // fake success
    }
    // 3. Check timestamp is recent (anti-bot)
    const requestTime = new Date(input.timestamp).getTime();
    if (Math.abs(Date.now() - requestTime) > 5 * 60 * 1000) {
      throw new AppError(400, 'VALIDATION', 'Request timestamp out of range');
    }
    // 4. Insert (or update) BetaSignup
    return db.insert(betaSignups)
      .values({
        email: input.email,
        name: input.name,
        salutation: input.salutation,
        pageUrl: input.pageUrl,
        userAgent: meta.userAgent,
        ipAddress: meta.ip,
        status: 'PENDING',
      })
      .onConflictDoUpdate({
        target: betaSignups.email,
        set: { name: input.name, pageUrl: input.pageUrl, ipAddress: meta.ip }
      })
      .returning();
  },
};
```

**Tests:**
- Valid signup creates row
- Duplicate email: updates name (not error)
- Honeypot: filled website returns fake success, no row inserted
- Timestamp too old: throws 400
- Email lowercase normalized

## Task 3: Rate-Limit (Redis-basiert)

**Files:**
- Create: `src/lib/rateLimit.ts` (Redis-basiert, nicht in-Memory wie 1.0)
- Tests

**Pattern:**
```typescript
export async function rateLimitPerIP(ip: string, key: string, maxRequests: number, windowSec: number): Promise<boolean> {
  const redis = getRedisClient();
  const bucket = `${key}:${ip}`;
  const current = await redis.incr(bucket);
  if (current === 1) {
    await redis.expire(bucket, windowSec);
  }
  return current > maxRequests;
}
```

**Tests:**
- First 3 requests: allowed
- 4th request: blocked
- After window: counter resets

## Task 4: Route

**Files:**
- Create: `src/routes/marketing.ts`

**routes/marketing.ts (Skizze):**
```typescript
import { Router } from 'express';
import { validateBody } from '../middleware/validate';
import { betaSignupService } from '../modules/marketing/betaSignupService';
import { rateLimitPerIP } from '../lib/rateLimit';

const router = Router();

router.post('/beta-signup', async (req, res, next) => {
  // 1. Rate-Limit (3/min/IP)
  const allowed = await rateLimitPerIP(req.ip!, 'beta-signup', 3, 60);
  if (!allowed) {
    return res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many requests' } });
  }
  // 2. Validate + process
  next();
}, validateBody(BetaSignupSchema), async (req, res, next) => {
  try {
    const result = await betaSignupService.signUp(req.body, {
      ip: req.ip!, userAgent: req.headers['user-agent'],
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
```

## Definition of Done

- [ ] Migration (0017)
- [ ] Schema (beta_signups mit citext-Email)
- [ ] Service: Zod-Validation, Honeypot, Timestamp-Check
- [ ] Rate-Limit (Redis-basiert, 3/min/IP)
- [ ] Route: POST /api/beta-signup
- [ ] Tests: ≥ 80% Coverage
- [ ] All Quality-Gates PASSED
