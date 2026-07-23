import { describe, it, expect } from 'vitest';

describe('DB dependencies', () => {
  it('drizzle-orm is installed', async () => {
    const drizzle = await import('drizzle-orm');
    expect(drizzle).toBeDefined();
    expect(drizzle.sql).toBeDefined();
  });

  it('drizzle-orm/pg-core is installed', async () => {
    const pgCore = await import('drizzle-orm/pg-core');
    expect(pgCore).toBeDefined();
    expect(pgCore.pgTable).toBeDefined();
  });

  it('drizzle-orm/node-postgres is installed', async () => {
    const drizzlePg = await import('drizzle-orm/node-postgres');
    expect(drizzlePg).toBeDefined();
    expect(drizzlePg.drizzle).toBeDefined();
  });

  it('pg is installed', async () => {
    const pg = await import('pg');
    expect(pg).toBeDefined();
    expect(pg.Pool).toBeDefined();
  });
});
