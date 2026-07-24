# Welle 7 Plan 04: Sync-Worker (kontinuierlich)

> **Status:** Draft | **Aufwand:** 1 Tag

## Goal

Zwischen Welle 5 (erste 2.0-User) und Welle 8 (Cutover) läuft ein Sync-Worker, der neue/geänderte 1.0-Daten alle 5min nach 2.0 repliziert.

## Architecture

```
src/workers/sync-worker.ts

  BullMQ-Worker "sync-1to2"
    Cron: "*/5 * * * *"
    Process:
      1. Fetch all rows from 1.0 where updatedAt > lastSyncAt
      2. Upsert into 2.0
      3. Update ID-Translation
      4. Log stats
```

## sync-worker.ts (Skizze)

```typescript
import { registerWorker, registerRepeatable, getQueue } from '../lib/queues';
import { db } from '../db/client';
import { sql } from 'drizzle-orm';
import { users, producerProfiles, products, /* ... */ } from '../db/schema';
import { logger } from '../lib/logger';

const SYNC_STATE_KEY = 'sync:1to2:last_run';

async function getLastSyncAt(): Promise<Date> {
  const { rows } = await db.execute(sql`
    SELECT value FROM wirtschaft2.sync_state WHERE key = ${SYNC_STATE_KEY}
  `);
  return rows.length > 0 ? new Date(rows[0].value) : new Date(0);
}

async function setLastSyncAt(at: Date) {
  await db.execute(sql`
    INSERT INTO wirtschaft2.sync_state (key, value)
    VALUES (${SYNC_STATE_KEY}, ${at.toISOString()})
    ON CONFLICT (key) DO UPDATE SET value = ${at.toISOString()}
  `);
}

async function syncUsers() {
  const lastSync = await getLastSyncAt();
  const { rows: changed } = await db.execute(sql`
    SELECT * FROM public.users
    WHERE "updatedAt" > ${lastSync.toISOString()}
  `);
  for (const old of changed) {
    // Upsert in 2.0 (idempotent)
    const [newUser] = await db.insert(users).values({
      email: old.email.toLowerCase(),
      // ...
    }).onConflictDoUpdate({
      target: users.email,
      set: { /* updated fields */ }
    }).returning({ id: users.id });
    // ID-Translation
    // ...
  }
  return changed.length;
}

export const syncWorker = registerWorker('sync-1to2', async (job) => {
  const start = Date.now();
  const userCount = await syncUsers();
  const producerCount = await syncProducers();
  const productCount = await syncProducts();
  // ... mehr Entities
  await setLastSyncAt(new Date());
  logger.info({ jobId: job.id, duration: Date.now() - start, userCount, producerCount, productCount }, 'sync complete');
  return { userCount, producerCount, productCount };
});

registerRepeatable('sync-1to2', { pattern: '*/5 * * * *' });
```

## Tests

- Mock 1.0 mit Test-Data
- Run sync
- Verify 2.0-Data korrekt
- Verify idempotency (run twice, no duplicates)

## Definition of Done

- [ ] Sync-Worker läuft alle 5min
- [ ] Idempotent (kann mehrfach laufen)
- [ ] Logs stats pro Run
- [ ] Tests grün
- [ ] All Quality-Gates PASSED
