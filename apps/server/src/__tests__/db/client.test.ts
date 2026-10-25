import { describe, it, expect } from 'vitest';

// DATABASE_URL wird via vitest-Setup-File gesetzt (siehe vitest.config.ts)
// Fallback für direkten CLI-Aufruf ohne Setup
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgres://wirtschaft:wirtschaft@192.168.1.154:5432/wirtschaft_dev?schema=wirtschaft2';
}

// Dynamic import NACH env-Setup
const { db, writePool, readPool, dbRead, hasReadReplica } = await import('../../db/client.js');

describe('Drizzle client', () => {
  // HINWEIS: pool.end() wird NICHT hier aufgerufen — andere Test-Files
  // nutzen denselben Pool. Vitest cleaned bei process exit.

  it('exports db instance', () => {
    expect(db).toBeDefined();
  });

  it('exports writePool instance', () => {
    expect(writePool).toBeDefined();
    expect(writePool.totalCount).toBeGreaterThanOrEqual(0);
  });

  it('exports dbRead instance (Welle 9 #9.2)', () => {
    expect(dbRead).toBeDefined();
  });

  it('hasReadReplica is false when DATABASE_READ_URL unset (default in tests)', () => {
    expect(hasReadReplica).toBe(false);
  });

  it('can execute raw SQL via writePool (live db connection)', async () => {
    const result = await writePool.query<{ connected: number }>('SELECT 1 as connected');
    expect(result.rows[0].connected).toBe(1);
  });

  it('connects to wirtschaft2 schema', async () => {
    const result = await writePool.query<{ schema: string }>('SELECT current_schema() as schema');
    expect(result.rows[0].schema).toBe('wirtschaft2');
  });

  it('dbRead uses wirtschaft2 even without DATABASE_READ_URL', async () => {
    const result = await readPool.query<{ schema: string }>('SELECT current_schema() as schema');
    expect(result.rows[0].schema).toBe('wirtschaft2');
    expect(dbRead).toBeDefined();
  });
});
