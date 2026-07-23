import { Queue, Worker, type QueueOptions, type WorkerOptions, type Job } from 'bullmq';
import IORedis from 'ioredis';
import { logger } from './logger.js';

const REDIS_URL = process.env.REDIS_URL;
if (!REDIS_URL) {
  throw new Error('REDIS_URL env var is required');
}

/**
 * Shared Redis-Connection für alle BullMQ-Queues und -Workers.
 * `maxRetriesPerRequest: null` ist BullMQ-Anforderung (verhindert Command-Timeout-Errors).
 */
export const redisConnection = new IORedis(REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

/**
 * Default-Job-Options für alle Queues.
 * - 3 Retry-Attempts mit Exponential-Backoff (1s, 2s, 4s)
 * - Completed Jobs: 7 Tage / max 1000
 * - Failed Jobs: 30 Tage (für Debugging)
 */
export const defaultJobOpts = {
  attempts: 3,
  backoff: { type: 'exponential' as const, delay: 1000 },
  removeOnComplete: { age: 7 * 24 * 60 * 60, count: 1000 },
  removeOnFail: { age: 30 * 24 * 60 * 60 },
};

const queues = new Map<string, Queue>();
const workers = new Map<string, Worker>();

/**
 * Singleton-Queue-Registry: getQueue(name) gibt immer dieselbe Queue-Instance.
 */
export function getQueue(name: string, opts: Partial<QueueOptions> = {}): Queue {
  if (!queues.has(name)) {
    queues.set(name, new Queue(name, {
      connection: redisConnection,
      defaultJobOptions: defaultJobOpts,
      ...opts,
    }));
  }
  return queues.get(name)!;
}

/**
 * Singleton-Worker-Registry: registerWorker(name, processor).
 * Wirft, wenn der gleiche Name schon registriert ist (verhindert versehentliches Doppel-Processing).
 */
export function registerWorker<T = unknown>(
  name: string,
  processor: (job: Job<T>) => Promise<unknown>,
  opts: Partial<WorkerOptions> = {},
): Worker {
  if (workers.has(name)) {
    throw new Error(`Worker '${name}' already registered`);
  }
  const worker = new Worker<T>(name, processor, {
    connection: redisConnection,
    lockDuration: 120_000, // 2 min max job duration
    stalledInterval: 30_000, // check every 30s
    concurrency: 1,
    ...opts,
  });

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, queueName: name, err: err.message }, 'worker job failed');
  });
  worker.on('completed', (job, result) => {
    logger.info({ jobId: job.id, queueName: name, result }, 'worker job completed');
  });

  workers.set(name, worker);
  return worker;
}

/**
 * Graceful-Shutdown: alle Workers und Queues schließen, Redis-Connection beenden.
 */
export async function shutdownWorkers(): Promise<void> {
  logger.info({ workers: workers.size, queues: queues.size }, 'shutting down workers + queues');

  await Promise.all(
    Array.from(workers.values()).map(async (w) => {
      try {
        await w.close();
      } catch (err) {
        logger.error({ err: (err as Error).message }, 'worker close failed');
      }
    }),
  );
  workers.clear();

  await Promise.all(
    Array.from(queues.values()).map(async (q) => {
      try {
        await q.close();
      } catch (err) {
        logger.error({ err: (err as Error).message }, 'queue close failed');
      }
    }),
  );
  queues.clear();

  await redisConnection.quit();
  logger.info('workers + queues shut down complete');
}

/**
 * Test-Helper: nur in Vitest-Tests verwenden.
 * Setzt die internen Maps zurück, damit Tests isoliert laufen.
 */
export function __resetQueuesForTesting(): void {
  queues.clear();
  workers.clear();
}
