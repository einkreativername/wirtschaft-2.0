# Welle 2 Plan 01: Modul user (Auth + Profile)

> **Status:** Draft | **Repo:** wirtschaft-server | **Aufwand:** 3 Tage
> **Spec:** `docs/superpowers/specs/welle-2/README.md` (Modul 1)

## Goal

Vollständiges `user`-Modul: `userService` (User-CRUD), `authService` (Login/Register/Refresh/Logout), `producerService`, `consumerService`, `municipalService`, `adminService`. Plus Routes für `/api/user/me`, `/api/profile/*`, `/api/admin/*`.

## Architecture

```
src/modules/user/
├── userService.ts        # User-CRUD (IDOR-safe)
├── authService.ts        # Auth-Logic (Register, Login, Refresh, Logout)
├── producerService.ts    # Producer-Profile-CRUD
├── consumerService.ts    # Consumer-Profile-CRUD
├── municipalService.ts   # Municipal-Profile-CRUD (Stub)
├── adminService.ts       # User-Management (Admin-only)
├── errors.ts             # UserError-Klassen
└── __tests__/            # vitest

src/db/
└── schema-user.ts        # users + profiles + refresh_tokens (Welle 1: nur users+refresh, jetzt profiles dazu)
```

## Task 1: Schema-Erweiterung (Profile-Tabellen)

**Files:**
- Create: `migrations/0003_producer_profiles.sql`
- Create: `migrations/0004_consumer_profiles.sql`
- Create: `migrations/0005_municipal_profiles.sql`
- Modify: `src/db/schema-user.ts` (Profile-Tabellen hinzufügen)

**Migrations-SQL (Beispiel producer_profiles):**
```sql
CREATE TABLE producer_profiles (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  business_name VARCHAR(255) NOT NULL,
  description TEXT,
  address TEXT,
  phone VARCHAR(32),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  verified_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  cover_image TEXT,
  profile_image TEXT,
  -- ... 30+ weitere Felder
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_producer_profiles_user_id ON producer_profiles(user_id);
CREATE INDEX idx_producer_profiles_is_verified ON producer_profiles(is_verified);
CREATE INDEX idx_producer_profiles_geo ON producer_profiles(latitude, longitude) WHERE deleted_at IS NULL;
```

**Drizzle-Schema (analog für alle 3 Profile):**
```typescript
// src/db/schema-user.ts (Erweiterung)
export const producerProfiles = pgTable('producer_profiles', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: bigint('user_id', { mode: 'number' }).notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  businessName: varchar('business_name', { length: 255 }).notNull(),
  // ... 30+ Felder
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
});
```

### Step 1: RED — Test schreiben
**File:** `src/__tests__/db/schema-user.test.ts`
- Test: producer_profiles-Schema exportiert `businessName`-Feld
- Test: consumer_profiles-Schema exportiert `radius`-Feld (default 10)
- Test: municipal_profiles-Schema exportiert `municipality`-Feld

### Step 2: RED — Test fail
```bash
npm test -- schema-user.test.ts
# Expected: FAIL
```

### Step 3: GREEN — Schema-Definitionen schreiben
(Drizzle-Schema-Files erstellen, siehe oben)

### Step 4: GREEN — Test pass
```bash
npm test -- schema-user.test.ts
# Expected: PASS
```

### Step 5: Migrationen ausführen
```bash
npm run db:push
# Expected: producer_profiles, consumer_profiles, municipal_profiles in DB
psql $DATABASE_URL -c "\dt" | grep profiles
```

### Step 6: COMMIT
```bash
git add src/db/schema-user.ts migrations/
git commit -m "feat(user): schema for producer/consumer/municipal profiles + migrations"
```

## Task 2: userService + Tests

**Files:**
- Create: `src/modules/user/userService.ts`
- Create: `src/modules/user/__tests__/userService.test.ts`
- Create: `src/modules/user/errors.ts`

**userService.ts (Skizze):**
```typescript
export const userService = {
  async getById(id: bigint, requestingUserId: string) {
    // IDOR-safe: nur eigene User-Profile sehen
    if (String(id) !== requestingUserId) {
      throw new AppError(403, 'FORBIDDEN', 'Cannot view other users');
    }
    const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
    return user;
  },

  async update(id: bigint, requestingUserId: string, patch: UpdateUserInput) {
    if (String(id) !== requestingUserId) {
      throw new AppError(403, 'FORBIDDEN', 'Cannot update other users');
    }
    const [updated] = await db.update(users)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return updated;
  },

  async deactivate(id: bigint, requestingUserId: string) {
    if (String(id) !== requestingUserId) {
      throw new AppError(403, 'FORBIDDEN', 'Cannot deactivate other users');
    }
    await db.update(users)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(users.id, id));
  },
};
```

**Tests (Skizze):**
- `userService.getById` returns user when ID matches requestingUser
- `userService.getById` throws 403 when ID mismatch
- `userService.update` updates only own user
- IDOR-Test: cross-user access blocked

### Step 1-6: TDD-Pattern wie Task 1
- Test schreiben (RED)
- Implementation (GREEN)
- Quality-Gate (lint, typecheck, coverage)
- Conventional Commit

## Task 3: authService (Refresh-Token-Rotation)

**Files:**
- Create: `src/modules/user/authService.ts`
- Create: `src/modules/user/__tests__/authService.test.ts`

**authService.ts (Skizze):**
```typescript
export const authService = {
  async register(input: RegisterInput, meta: { userAgent?: string; ip?: string }) {
    // 1. Validate (Zod)
    // 2. Check if email exists
    // 3. Hash password
    // 4. Insert user
    // 5. Generate access + refresh tokens
    // 6. Insert refresh-token-hash
    // 7. Return tokens + user
  },

  async login(input: LoginInput, meta) {
    // 1. Find user by email
    // 2. Verify password
    // 3. Generate tokens
    // 4. Return
  },

  async refresh(refreshToken: string, meta) {
    // 1. Hash incoming token
    // 2. Find in DB
    // 3. Check not expired, not revoked
    // 4. Reuse-Detection: if revoked but family active → revoke whole family
    // 5. Rotate: revoke old, generate new
    // 6. Return new tokens
  },

  async logout(refreshToken: string) {
    // 1. Hash token
    // 2. Mark as revoked in DB
  },
};
```

**Tests:**
- register: creates user, returns tokens
- register: rejects duplicate email
- login: returns tokens for valid credentials
- login: rejects invalid password
- refresh: rotates tokens (old becomes invalid)
- refresh: detects reuse → revokes family
- logout: marks token as revoked

## Task 4: producerService, consumerService, municipalService (CRUD + IDOR)

**Files:**
- Create: `src/modules/user/producerService.ts`
- Create: `src/modules/user/consumerService.ts`
- Create: `src/modules/user/municipalService.ts`
- Tests pro Service

**producerService.ts (Skizze):**
```typescript
export const producerService = {
  async getMyProfile(userId: string) {
    const [profile] = await db.select().from(producerProfiles)
      .where(eq(producerProfiles.userId, userId)).limit(1);
    if (!profile) throw new AppError(404, 'NOT_FOUND', 'Producer profile not found');
    return profile;
  },

  async upsert(userId: string, input: UpsertProducerProfileInput) {
    // Insert or update
    const [profile] = await db.insert(producerProfiles)
      .values({ userId, ...input })
      .onConflictDoUpdate({ target: producerProfiles.userId, set: { ...input, updatedAt: new Date() } })
      .returning();
    return profile;
  },

  async requestVerification(userId: string, documents: DocumentInput[]) {
    // 1. Insert documents
    // 2. Set is_verified = false (wartet auf Admin)
    // 3. Return mit Status 'pending'
  },
};
```

## Task 5: Routes (auth + profile + admin)

**Files:**
- Create: `src/routes/auth.ts` (Welle 1 hat Skeleton, jetzt voll)
- Create: `src/routes/profile.ts`
- Create: `src/routes/admin.ts`
- Tests pro Route

**routes/profile.ts (Skizze):**
```typescript
import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { z } from 'zod';
import { userService, producerService, consumerService } from '../modules/user';

const router = Router();
router.use(requireAuth());

router.get('/me', (req, res) => userService.getById(req.user.sub, req.user.sub).then(...));

router.patch('/producer', requireRole('PRODUCER'),
  validateBody(producerProfileSchema),
  (req, res) => producerService.upsert(req.user.sub, req.body).then(...));
```

**Tests:**
- GET /profile/me mit Auth → 200 + User-Daten
- GET /profile/me ohne Auth → 401
- PATCH /profile/producer mit CONSUMER-Rolle → 403
- PATCH /profile/producer mit PRODUCER-Rolle → 200 + updated profile

## Definition of Done

- [ ] 3 Migrationen (0003-0005) angewendet
- [ ] 5 Services implementiert (user, auth, producer, consumer, municipal)
- [ ] 3 Route-Files (auth, profile, admin)
- [ ] Tests: ≥ 80% Coverage pro Service
- [ ] IDOR-Tests: cross-user access blocked
- [ ] Refresh-Token-Rotation getestet (reuse-detection)
- [ ] All Quality-Gates PASSED
- [ ] Conventional Commits

## Verification

```bash
# 1. Migrations
npm run db:push
psql $DATABASE_URL -c "SELECT tablename FROM pg_tables WHERE schemaname = 'wirtschaft2'"

# 2. Tests
npm test -- modules/user

# 3. Manual
curl -X POST http://localhost:3001/auth/register -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","firstName":"Test","lastName":"User","role":"CONSUMER"}'
curl -X GET http://localhost:3001/profile/me -H "Authorization: Bearer <token>"
```
