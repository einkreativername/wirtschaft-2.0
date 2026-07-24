/**
 * Health / Readiness probes (Production-Hardening #P.9)
 *
 * - Liveness  (/health):       process up → always 200
 * - Readiness (/health/ready): Postgres + Redis must respond
 */
import { pool } from '../db/client.js';
import { pingRedis } from './redis.js';

export type DependencyStatus = 'up' | 'down';

export interface HealthLiveness {
  status: 'ok';
  service: string;
}

export interface HealthReadiness {
  status: 'ready' | 'not_ready';
  service: string;
  version: string;
  uptime: number;
  env: string;
  checks: {
    postgres: DependencyStatus;
    redis: DependencyStatus;
  };
}

export interface ReadinessContext {
  service: string;
  version: string;
  startTime: number;
}

export async function checkPostgres(timeoutMs = 2_000): Promise<boolean> {
  try {
    const result = await Promise.race([
      pool.query('SELECT 1 AS ok'),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('postgres ping timeout')), timeoutMs);
      }),
    ]);
    return result.rows?.[0]?.ok === 1;
  } catch {
    return false;
  }
}

export async function checkRedis(timeoutMs = 2_000): Promise<boolean> {
  return pingRedis(timeoutMs);
}

/**
 * Liveness payload — no dependency checks (k8s/Railway liveness probe).
 */
export function getLiveness(service: string): HealthLiveness {
  return { status: 'ok', service };
}

/**
 * Readiness payload — fails if Postgres or Redis is unreachable.
 */
export async function getReadiness(ctx: ReadinessContext): Promise<HealthReadiness> {
  const [postgresOk, redisOk] = await Promise.all([checkPostgres(), checkRedis()]);
  const ready = postgresOk && redisOk;

  return {
    status: ready ? 'ready' : 'not_ready',
    service: ctx.service,
    version: ctx.version,
    uptime: Math.floor((Date.now() - ctx.startTime) / 1000),
    env: process.env.NODE_ENV ?? 'development',
    checks: {
      postgres: postgresOk ? 'up' : 'down',
      redis: redisOk ? 'up' : 'down',
    },
  };
}
