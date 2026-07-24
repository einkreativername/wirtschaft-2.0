import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.js';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error('DATABASE_URL env var is required');
}

// Connection-Pool (max 10 Connections, idle-Timeout 30s, connect-Timeout 5s)
const pool = new Pool({
  connectionString: DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

// Set search_path on every new connection (PostgreSQL doesn't honor ?schema= param)
pool.on('connect', (client) => {
  client.query('SET search_path TO wirtschaft2, public').catch((err) => {
    console.error('Failed to set search_path on new connection', err);
  });
});

export const db = drizzle(pool, { schema });
export { pool, schema };
