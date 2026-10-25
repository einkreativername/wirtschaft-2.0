import { afterEach, describe, expect, it, vi } from 'vitest';

const originalDatabaseUrl = process.env.DATABASE_URL;
const originalRedisUrl = process.env.REDIS_URL;

afterEach(() => {
  if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = originalDatabaseUrl;
  if (originalRedisUrl === undefined) delete process.env.REDIS_URL;
  else process.env.REDIS_URL = originalRedisUrl;
});

describe('test environment defaults', () => {
  it('uses the local development infrastructure when no URLs are provided', async () => {
    delete process.env.DATABASE_URL;
    delete process.env.REDIS_URL;
    vi.resetModules();

    await import('../test-setup.js');

    expect(process.env.DATABASE_URL).toBe(
      'postgres://wirtschaft:wirtschaft@localhost:5432/wirtschaft_dev?schema=wirtschaft2',
    );
    expect(process.env.REDIS_URL).toBe('redis://localhost:6379');
  });
});
