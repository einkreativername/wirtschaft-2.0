# Welle 9 #9.2 — DB-Read-Replicas (Read/Write-Split)

## Goal

Postgres-Read-Traffic vom Primary entkoppeln. Drizzle-Clients `db` (write) und `dbRead` (read) parallel; Read-heavy Routes können auf `dbRead` umgestellt werden, ohne Code-Inversion.

- **Infra:** Zwei pg-Pools, zwei drizzle-Clients, Fallback wenn `DATABASE_READ_URL` nicht gesetzt
- **Coverage:** Test-Setup funktioniert mit EINER Connection
- **Migration:** Read-heavy Services schrittweise auf `dbRead` umstellen (Top-Kandidaten: Products/Catalog, Reviews, Search, Public-Regions, Edge-Node-Health, Municipal-Stats)

## Bestehend

- `apps/server/src/db/client.ts` definiert `db` (drizzle über pg.Pool) mit `DATABASE_URL`
- Alle ~30 Service-Module nutzen `db` aus dem client
- Test-Setup (vitest config) verwendet dieselbe `DATABASE_URL`
- `apps/server/migrations/0024_*.sql` etc. sind idempotent — können gegen Primary laufen
- `docker-compose.yml` startet nur 1 Postgres (kein Replica-Setup)
- Production-Stack hat noch keinen Replica

## Was fehlt

1. **db/client.ts** erweitern um `readPool` + `dbRead`, mit Fallback
2. **Test-Setup** sicherstellen, dass Tests mit einer Connection laufen
3. **Service-Migration** für die Top-3 Read-Heavy-Services:
   - `catalogService` (Product-Listen, Search, Group-Discovery)
   - `reviewService` (Listen, Aggregates)
   - `searchService` (Full-Text-Search)
4. **Doku-Notiz** in AGENTS.md: "Read-Queries sollen `dbRead` nutzen, Writes `db`"

## Implementation

### 1. `db/client.ts` — Read/Write-Split

```ts
const DATABASE_URL = process.env.DATABASE_URL;
const DATABASE_READ_URL = process.env.DATABASE_READ_URL;

if (!DATABASE_URL) throw new Error('DATABASE_URL env var is required');

// Write-Pool (Primary)
const writePool = new Pool({
  connectionString: DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

// Read-Pool (Replica, oder Fallback auf Primary für Dev/Test)
const readPool = new Pool({
  connectionString: DATABASE_READ_URL || DATABASE_URL,
  max: 10, // kann höher sein als write, da Replica mehr Queries verträgt
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

function setSearchPath(client: pg.Client) {
  return client.query('SET search_path TO wirtschaft2, public');
}

writePool.on('connect', setSearchPath);
if (DATABASE_READ_URL) {
  readPool.on('connect', setSearchPath);
}

export const db = drizzle(writePool, { schema });       // writes + transactions
export const dbRead = drizzle(readPool, { schema });   // reads
export { writePool, readPool, schema };

// Replica aktiv?
export const hasReadReplica = Boolean(DATABASE_READ_URL);
```

### 2. Service-Migration

In jedem Read-heavy Service:
```ts
import { dbRead } from '../../db/client.js';
// SELECT-Queries: dbRead.select()...
// INSERT/UPDATE/DELETE: db.select/insert/update/delete... (also db)
```

Aber: Wenn `dbRead` === `db` (Fallback im Dev/Test), ist das **transparent** — kein Performance-Unterschied, aber semantisch korrekt.

**Migrationskandidaten (Top-3 nach Query-Volumen):**

a) **`catalogService.listProducts()`** — Discover-Page, größter Read-Treffer
b) **`reviewService.listForProduct()`** — Reviews pro Product
c) **`searchService.search()`** — pg_trgm + ILIKE

Jede Migration:
- Ersetze `db.select` durch `dbRead.select` in den Read-Pfaden
- Lass `db.insert/update/delete` in den Write-Pfaden
- Test-Update falls nötig

### 3. Test-Setup

`apps/server/src/test-setup.ts` muss `DATABASE_READ_URL` nicht setzen → `dbRead` fällt automatisch auf Primary zurück. Kein Test-Update nötig.

### 4. Health-Check

`/health/ready` soll `hasReadReplica` reporten, damit Monitoring die Replica-Aktivität sieht.

```ts
// In health.ts
ready = {
  status: 'ready',
  replica: hasReadReplica ? 'active' : 'fallback',
  ...
}
```

## Acceptance

- [ ] `dbRead` Export in `db/client.ts` mit Fallback-Logik
- [ ] `hasReadReplica` Export für Health-Check
- [ ] Mindestens 3 Read-heavy-Services auf `dbRead` umgestellt (catalog, review, search)
- [ ] Health-Endpoint zeigt `replica: active|fallback`
- [ ] Alle bestehenden Tests grün (mit Fallback = primary = gleicher Pool, sollte transparent sein)
- [ ] Dev-Server läuft mit `DATABASE_READ_URL` unset → `hasReadReplica === false`
- [ ] Doc-Notiz in AGENTS.md: "Welche Routes nutzen `dbRead`?"

## Out-of-Scope

- Connection-Pool-Tuning (PgBouncer, statement_timeout) — separates Item
- Read-after-Write-Konsistenz (Sticky-Sessions, Read-Your-Writes) — Application-Layer-Thema, follow-up
- Stale-Replica-Toleranz (z.B. Replica 5s hinter Primary) — Monitoring, follow-up
- Automatischer Failover (Replica → Primary) — Infra-Thema
