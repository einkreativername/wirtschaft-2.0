# Welle 1 Plan 01: Bucket 02 — DB (Drizzle + Soft-Delete + Migrations)

> **Status:** Draft
> **Repo:** wirtschaft-server
> **Quelle:** `lexiclaw/docs/digitaldorf-transfer/02-db/`
> **Geschätzter Aufwand:** 2 Tage

## Goal

Drizzle-ORM ist in wirtschaft-server integriert mit:
- Connection-Pool (node-postgres)
- Schema-Definitionen (in Welle 1: nur `users` + `refresh_tokens`)
- Migration-Runner (Drizzle + Raw-SQL parallel)
- Soft-Delete-Helper (`whereActive(table)`)
- Erste Migrations: `0001_users.sql`, `0002_refresh_tokens.sql`

## Architecture

```
src/db/
├── client.ts          # Drizzle-Connection-Pool
├── schema.ts          # Tabellen-Definitionen (alle Domain-Tabellen, leer in Welle 1)
├── schema-user.ts     # users + refresh_tokens (Welle 1)
├── softDelete.ts      # whereActive() Helper
└── migrate.ts         # Migration-Runner

migrations/
├── 0001_users.sql
└── 0002_refresh_tokens.sql

drizzle.config.ts      # Drizzle-Kit-Config
```

## Tech Stack

| Tool | Version |
|---|---|
| drizzle-orm | ^0.45 |
| drizzle-kit | ^0.30 |
| pg | ^8 |
| @types/pg | (dev) |

## Task 1: Dependencies installieren

**Files:**
- Modify: `package.json`

### Step 1: RED — Test schreiben (Verify deps installiert)

**File:** `src/__tests__/db/dependencies.test.ts`

```typescript
import { describe, it, expect } from 'vitest';

describe('DB dependencies', () => {
  it('drizzle-orm is installed', async () => {
    const drizzle = await import('drizzle-orm');
    expect(drizzle).toBeDefined();
    expect(drizzle.pgTable).toBeDefined();
    expect(drizzle.sql).toBeDefined();
  });

  it('drizzle-kit is installed (devDep)', async () => {
    const drizzleKit = await import('drizzle-kit');
    expect(drizzleKit).toBeDefined();
  });

  it('pg is installed', async () => {
    const pg = await import('pg');
    expect(pg).toBeDefined();
    expect(pg.Pool).toBeDefined();
  });
});
```

### Step 2: RED — Test laufen lassen

```bash
npm test -- dependencies.test.ts
# Expected: FAIL (drizzle-orm not installed)
```

### Step 3: GREEN — Dependencies installieren

```bash
npm install drizzle-orm@^0.45 pg@^8
npm install -D drizzle-kit@^0.30 @types/pg
```

### Step 4: GREEN — Test grün

```bash
npm test -- dependencies.test.ts
# Expected: PASS
```

### Step 5: COMMIT

```bash
git add package.json package-lock.json
git commit -f "feat(db): install drizzle-orm + pg dependencies"
```

## Task 2: Drizzle-Connection-Pool

**Files:**
- Create: `src/db/client.ts`
- Create: `src/__tests__/db/client.test.ts`

**File:** `src/db/client.ts`

```typescript
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error('DATABASE_URL env var is required');
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

export const db = drizzle(pool, { schema });
export { pool };
```

**File:** `src/__tests__/db/client.test.ts`

```typescript
import { describe, it, expect } from 'vitest';
import { db, pool } from '../client';

describe('Drizzle client', () => {
  it('exports db instance', () => {
    expect(db).toBeDefined();
  });

  it('exports pool instance', () => {
    expect(pool).toBeDefined();
    expect(pool.totalCount).toBeGreaterThanOrEqual(0);
  });

  it('can execute raw SQL via pool', async () => {
    const result = await pool.query('SELECT 1 as connected');
    expect(result.rows[0].connected).toBe(1);
  });
});
```

**Commit:** `feat(db): drizzle connection pool`

## Task 3: Schema-Definition users + refresh_tokens

**Files:**
- Create: `src/db/schema-user.ts`
- Create: `migrations/0001_users.sql` (Raw-SQL)
- Create: `migrations/0002_refresh_tokens.sql` (Raw-SQL)
- Create: `drizzle.config.ts`

**File:** `src/db/schema-user.ts`

```typescript
import { pgTable, bigserial, varchar, text, boolean, timestamp, bigint, index, uniqueIndex } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: text('password_hash'), // nullable für OAuth-only-User
  firstName: varchar('first_name', { length: 64 }),
  lastName: varchar('last_name', { length: 64 }),
  role: varchar('role', { length: 32 }).notNull().default('CONSUMER'),
  emailVerified: boolean('email_verified').notNull().default(false),
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
  image: text('image'),
  isActive: boolean('is_active').notNull().default(true),
  onboarded: boolean('onboarded').notNull().default(false),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  // KI-Assistant-Features (ADR-0005: Schema behalten, Service entfällt)
  wantsAIFeatures: boolean('wants_ai_features').notNull().default(false),
  aiChannel: varchar('ai_channel', { length: 16 }),
  // ... weitere Felder in Welle 2 (Profile, OAuth, etc.)
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => ({
  emailIdx: uniqueIndex('idx_users_email').on(t.email),
  roleIdx: index('idx_users_role').on(t.role),
  deletedAtIdx: index('idx_users_deleted_at').on(t.deletedAt),
}));

export const refreshTokens = pgTable('refresh_tokens', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: bigint('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  // SHA-256-Hash des Tokens (Token selbst nur Client-side)
  tokenHash: text('token_hash').notNull().unique(),
  // Family-ID für Reuse-Detection (siehe Lexiclaw Bucket 01)
  familyId: varchar('family_id', { length: 64 }).notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  // User-Agent + IP für Audit
  userAgent: text('user_agent'),
  ipAddress: varchar('ip_address', { length: 64 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  tokenHashIdx: uniqueIndex('idx_refresh_tokens_token_hash').on(t.tokenHash),
  userIdIdx: index('idx_refresh_tokens_user_id').on(t.userId),
  familyIdIdx: index('idx_refresh_tokens_family_id').on(t.familyId),
  expiresAtIdx: index('idx_refresh_tokens_expires_at').on(t.expiresAt),
}));
```

**File:** `migrations/0001_users.sql`

```sql
-- 0001_users.sql
-- Erstellt users-Tabelle

CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT,
  first_name VARCHAR(64),
  last_name VARCHAR(64),
  role VARCHAR(32) NOT NULL DEFAULT 'CONSUMER',
  email_verified BOOLEAN NOT NULL DEFAULT false,
  email_verified_at TIMESTAMPTZ,
  image TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  onboarded BOOLEAN NOT NULL DEFAULT false,
  last_login_at TIMESTAMPTZ,
  wants_ai_features BOOLEAN NOT NULL DEFAULT false,
  ai_channel VARCHAR(16),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_deleted_at ON users(deleted_at);
```

**File:** `migrations/0002_refresh_tokens.sql`

```sql
-- 0002_refresh_tokens.sql
-- Erstellt refresh_tokens-Tabelle

CREATE TABLE refresh_tokens (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  family_id VARCHAR(64) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  user_agent TEXT,
  ip_address VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_family_id ON refresh_tokens(family_id);
CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);
```

**File:** `drizzle.config.ts`

```typescript
import type { Config } from 'drizzle-kit';

export default {
  schema: './src/db/schema.ts',
  out: './migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'postgres://localhost:5432/wirtschaft_dev',
  },
  verbose: true,
  strict: true,
} satisfies Config;
```

**Commit:** `feat(db): users + refresh_tokens schema + raw-sql migrations`

## Task 4: Soft-Delete-Helper

**Files:**
- Create: `src/db/softDelete.ts`
- Create: `src/__tests__/db/softDelete.test.ts`

**File:** `src/db/softDelete.ts`

```typescript
import { isNull, type SQL } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';

/**
 * Soft-Delete-Filter: gibt eine SQL-Bedingung zurück, die aktive Rows filtert.
 * 
 * Usage:
 *   const activeUsers = await db.select().from(users).where(whereActive(users.deletedAt));
 */
export function whereActive(deletedAtColumn: AnyPgColumn): SQL {
  return isNull(deletedAtColumn);
}
```

**File:** `src/__tests__/db/softDelete.test.ts`

```typescript
import { describe, it, expect } from 'vitest';
import { eq, isNull, and } from 'drizzle-orm';
import { db } from '../client';
import { users } from '../schema-user';
import { whereActive } from '../softDelete';

describe('softDelete.whereActive', () => {
  it('returns isNull SQL condition', () => {
    const condition = whereActive(users.deletedAt);
    expect(condition).toBeDefined();
  });

  it('filters out soft-deleted users', async () => {
    // Setup: insert + soft-delete
    const [user] = await db.insert(users).values({
      email: `test-${Date.now()}@example.com`,
      firstName: 'Test',
      lastName: 'User',
    }).returning();

    // Soft-delete
    await db.update(users).set({ deletedAt: new Date() }).where(eq(users.id, user.id));

    // Query with whereActive
    const active = await db.select().from(users).where(whereActive(users.deletedAt));
    expect(active.find(u => u.id === user.id)).toBeUndefined();

    // Cleanup
    await db.delete(users).where(eq(users.id, user.id));
  });
});
```

**Commit:** `feat(db): soft-delete helper whereActive()`

## Task 5: Migration-Runner

**Files:**
- Create: `src/db/migrate.ts`
- Create: `src/__tests__/db/migrate.test.ts`
- Modify: `package.json` (Scripts)

**File:** `src/db/migrate.ts`

```typescript
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error('DATABASE_URL is required for migration');
}

async function runMigrations() {
  const pool = new Pool({ connectionString: DATABASE_URL });
  const db = drizzle(pool);

  console.log('── Running migrations ──');
  await migrate(db, { migrationsFolder: './migrations' });
  console.log('✅ Migrations complete');

  await pool.end();
}

runMigrations().catch((err) => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
```

**File:** `package.json` (Scripts-Section)

```json
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:push": "tsx src/db/migrate.ts",
    "db:studio": "drizzle-kit studio",
    "db:reset": "bash scripts/db-reset.sh"
  }
}
```

**Commit:** `feat(db): migration runner + npm scripts`

## Task 6: App.ts Pipeline (Smoke-Test)

**Files:**
- Create: `src/app.ts`
- Modify: `src/index.ts`
- Create: `src/__tests__/app.test.ts`

**File:** `src/app.ts`

```typescript
import express, { type Express, type Request, type Response } from 'express';
import { requestIdMiddleware } from './middleware/requestId';
import { errorHandler } from './middleware/error';

export function createApp(): Express {
  const app = express();

  // Middleware-Pipeline (Welle 1: nur requestId + error-Handler)
  app.use(requestIdMiddleware);
  app.use(express.json({ limit: '1mb' }));

  // Health-Endpoint
  app.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'wirtschaft-server' });
  });

  // (Weitere Routes in Welle 2)

  // Zentraler Error-Handler (muss am Ende)
  app.use(errorHandler);

  return app;
}
```

**File:** `src/index.ts`

```typescript
import { createApp } from './app';

const port = Number(process.env.PORT ?? 3001);
const app = createApp();

app.listen(port, () => {
  console.log(`wirtschaft-server listening on :${port}`);
});
```

**File:** `src/middleware/requestId.ts` (Placeholder, vollständig in Plan 04)

```typescript
import { randomUUID } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

export const requestIdMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const requestId = (req.headers['x-request-id'] as string) ?? randomUUID();
  req.headers['x-request-id'] = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
};
```

**File:** `src/middleware/error.ts` (Placeholder)

```typescript
import type { Request, Response, NextFunction } from 'express';

export const errorHandler = (err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
};
```

**File:** `src/__tests__/app.test.ts`

```typescript
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

describe('app.createApp', () => {
  it('GET /health returns 200', async () => {
    const app = createApp();
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', service: 'wirtschaft-server' });
  });

  it('GET /health sets X-Request-Id header', async () => {
    const app = createApp();
    const res = await request(app).get('/health');
    expect(res.headers['x-request-id']).toBeDefined();
  });
});
```

**Commit:** `feat(app): express app skeleton with /health + middleware pipeline`

## Verification Checklist

- [ ] `npm run db:push` läuft erfolgreich (Schema in DB)
- [ ] `psql $DATABASE_URL -c "\dt"` zeigt `users` + `refresh_tokens`
- [ ] `npm test` PASSED (alle Bucket-02-Tests)
- [ ] Coverage ≥ 80% für db/-Files
- [ ] `npm run lint` PASSED
- [ ] `npm run typecheck` PASSED
- [ ] `npm run dev` startet Server auf :3001
- [ ] `curl http://localhost:3001/health` returns `{"status":"ok",...}`

## Rollback

- Falls Migration fehlschlägt: `npm run db:reset` (löscht Schema, neu erstellen)
- Falls Tests scheitern: `docker-compose down -v && docker-compose up -d` (frische DB)
