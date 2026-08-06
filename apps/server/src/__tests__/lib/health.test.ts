import { describe, it, expect, vi, afterEach } from 'vitest';
import { getLiveness, getReadiness, checkPostgres, checkRedis } from '../../lib/health.js';
import * as redisLib from '../../lib/redis.js';
import { writePool } from '../../db/client.js';

describe('getLiveness', () => {
  it('returns ok + service name without dependency checks', () => {
    expect(getLiveness('wirtschaft-server')).toEqual({
      status: 'ok',
      service: 'wirtschaft-server',
    });
  });
});

describe('checkPostgres', () => {
  it('returns true when SELECT 1 succeeds (live DB)', async () => {
    const ok = await checkPostgres();
    expect(ok).toBe(true);
  });

  it('returns false when writePool.query throws', async () => {
    const spy = vi.spyOn(writePool, 'query').mockRejectedValueOnce(new Error('db down'));
    const ok = await checkPostgres();
    expect(ok).toBe(false);
    spy.mockRestore();
  });
});

describe('checkRedis', () => {
  it('returns true when Redis PING succeeds (live Redis)', async () => {
    const ok = await checkRedis();
    expect(ok).toBe(true);
  });

  it('returns false when pingRedis returns false', async () => {
    const spy = vi.spyOn(redisLib, 'pingRedis').mockResolvedValueOnce(false);
    const ok = await checkRedis();
    expect(ok).toBe(false);
    spy.mockRestore();
  });
});

describe('getReadiness', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns ready when postgres + redis are up', async () => {
    const start = Date.now() - 5_000;
    const body = await getReadiness({
      service: 'wirtschaft-server',
      version: '0.1.0',
      startTime: start,
    });

    expect(body.status).toBe('ready');
    expect(body.checks).toEqual({ postgres: 'up', redis: 'up' });
    expect(body.version).toBe('0.1.0');
    expect(body.uptime).toBeGreaterThanOrEqual(4);
  });

  it('returns not_ready when redis is down', async () => {
    vi.spyOn(redisLib, 'pingRedis').mockResolvedValue(false);

    const body = await getReadiness({
      service: 'wirtschaft-server',
      version: '0.1.0',
      startTime: Date.now(),
    });

    expect(body.status).toBe('not_ready');
    expect(body.checks.redis).toBe('down');
    expect(body.checks.postgres).toBe('up');
  });

  it('returns not_ready when postgres is down', async () => {
    vi.spyOn(writePool, 'query').mockRejectedValue(new Error('connection refused'));

    const body = await getReadiness({
      service: 'wirtschaft-server',
      version: '0.1.0',
      startTime: Date.now(),
    });

    expect(body.status).toBe('not_ready');
    expect(body.checks.postgres).toBe('down');
  });

  it('reports replica: fallback when DATABASE_READ_URL unset', async () => {
    const body = await getReadiness({
      service: 'wirtschaft-server',
      version: '0.1.0',
      startTime: Date.now(),
    });
    expect(body.replica).toBe('fallback');
  });
});
