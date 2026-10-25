import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool, type PoolClient } from 'pg';
import * as schema from './schema.js';

const DATABASE_URL = process.env.DATABASE_URL;
const DATABASE_READ_URL = process.env.DATABASE_READ_URL;

if (!DATABASE_URL) {
  throw new Error('DATABASE_URL env var is required');
}

// Welle 9 #9.2: Read/Write-Split. Im Dev/Test ohne DATABASE_READ_URL fallen
// beide Pools auf dieselbe Connection zurück — `dbRead === db` semantisch.
const writePool = new Pool({
  connectionString: DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

const readPool = new Pool({
  // Fallback auf Primary, falls keine Replica konfiguriert ist
  connectionString: DATABASE_READ_URL || DATABASE_URL,
  // Read-Pool darf größer sein — Replicas vertragen mehr Query-Volumen
  max: Number(process.env.DATABASE_READ_POOL_MAX ?? 20),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

// Set search_path on every new connection (PostgreSQL doesn't honor ?schema= param)
function setSearchPath(client: PoolClient) {
  return client.query('SET search_path TO wirtschaft2, public').catch((err) => {
    console.error('Failed to set search_path on new connection', err);
  });
}

// Zwei Pool-Objekte, auch wenn beide dieselbe URL nutzen. Ohne Hook auf dem
// Read-Pool sucht dbRead in public, sobald die Rolle keinen search_path hat
// (frisches Railway-Postgres, ohne docker-entrypoint-initdb.d).
writePool.on('connect', setSearchPath);
readPool.on('connect', setSearchPath);

export const db = drizzle(writePool, { schema });
// Welle 9 #9.2: Read-Connection für SELECT-Queries.
// Fallback auf Primary wenn keine Replica konfiguriert → transparent.
export const dbRead = drizzle(readPool, { schema });
export const hasReadReplica = Boolean(DATABASE_READ_URL);
export { writePool, readPool, schema };
