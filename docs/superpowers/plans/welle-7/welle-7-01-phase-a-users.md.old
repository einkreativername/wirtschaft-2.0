# Welle 7 Plan 01: Phase A — User + Auth Migration

> **Status:** Draft | **Aufwand:** 1 Tag

## Goal

User-Tabelle von 1.0 (`public.users`, Prisma cuids) nach 2.0 (`wirtschaft2.users`, bigserial) migrieren. Plus `refresh_tokens`, `email_verification_tokens`.

## Script: `phase-a-users.ts`

```typescript
import { db } from '../db/client';
import { users, refreshTokens, emailVerificationTokens } from '../db/schema-user';
import { sql } from 'drizzle-orm';

async function migrateUsers() {
  // 1. Read from 1.0 (public schema, Prisma)
  const { rows: oldUsers } = await db.execute(sql`
    SELECT id, email, password, "firstName", "lastName", role,
           "emailVerified", image, "isActive", onboarded,
           "createdAt", "updatedAt", "lastLoginAt"
    FROM public.users
    WHERE "deletedAt" IS NULL
  `);

  console.log(`Found ${oldUsers.length} users in 1.0`);

  // 2. ID-Translation-Tabelle leeren
  await db.execute(sql`DELETE FROM wirtschaft2.id_translation WHERE entity_type = 'user'`);

  // 3. Insert into 2.0 + ID-Translation
  for (const old of oldUsers) {
    const [newUser] = await db.insert(users).values({
      email: old.email.toLowerCase(),
      passwordHash: old.password, // bcrypt-compatible
      firstName: old.firstName,
      lastName: old.lastName,
      role: old.role,
      emailVerified: old.emailVerified !== null,
      emailVerifiedAt: old.emailVerified,
      image: old.image,
      isActive: old.isActive ?? true,
      onboarded: old.onboarded ?? false,
      lastLoginAt: old.lastLoginAt,
      createdAt: old.createdAt,
      updatedAt: old.updatedAt,
    }).returning({ id: users.id });

    // ID-Translation speichern
    await db.execute(sql`
      INSERT INTO wirtschaft2.id_translation (entity_type, old_id, new_id)
      VALUES ('user', ${old.id}, ${newUser.id})
    `);
  }

  console.log(`Migrated ${oldUsers.length} users`);
}
```

## Validation

```sql
-- Check: gleiche Anzahl
SELECT COUNT(*) FROM public.users WHERE "deletedAt" IS NULL;  -- z.B. 1000
SELECT COUNT(*) FROM wirtschaft2.users;                       -- expected 1000

-- Check: keine doppelten Emails
SELECT email, COUNT(*) FROM wirtschaft2.users GROUP BY email HAVING COUNT(*) > 1;  -- 0 rows

-- Check: bcrypt-Hashes kompatibel
SELECT id, email, password_hash IS NOT NULL AS has_hash FROM wirtschaft2.users LIMIT 5;
```

## Tests

- `tests/migration/phase-a-users.test.ts`: 
  - Test mit 10 Mock-Users aus 1.0-Stub
  - Verify 2.0-Insert korrekt
  - Verify ID-Translation-Table

## Definition of Done

- [ ] phase-a-users.ts geschrieben + idempotent (kann mehrfach laufen)
- [ ] Tests mit Mock-Data grün
- [ ] Auf Dev-DB validiert
- [ ] All Quality-Gates PASSED
