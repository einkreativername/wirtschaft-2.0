# Welle 1 Plan 05: Bucket 03 — Workers (BullMQ + Graceful-Shutdown + CAS)

> **Status:** Draft
> **Repo:** wirtschaft-server
> **Quelle:** `lexiclaw/docs/digitaldorf-transfer/03-workers/`
> **Geschätzter Aufwand:** 0.5 Tage

## Goal

BullMQ-Skeleton mit zentralem `queues.ts`, `defaultJobOpts`, Graceful-Shutdown, CAS-Pattern.

## Task 1: queues.ts

**File:** `src/lib/queues.ts`

```typescript
import { Queue, Worker, type QueueOptions, type WorkerOptions, type Job } from 'bullmq';
import IORedis from 'ioredis';

const REDIS_URL = process.env.REDIS_URL;
if (!REDIS_URL) throw new Error('REDIS_URL env var is required');

export const redisConnection = new IORedis(REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

export const defaultJobOpts = {
  attempts: 3,
  backoff: { type: 'exponential' as const, delay: 1000 },
  removeOnComplete: { age: 7 * 24 * 60 * 60, count: 1000 },
  removeOnFail: { age: 30 * 24 * 60 * 60 },
};

const queues = new Map<string, Queue>();
const workers = new Map<string, Worker>();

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

export function registerWorker<T = any>(
  name: string,
  processor: (job: Job<T>) => Promise<any>,
  opts: Partial<WorkerOptions> = {}
): Worker {
  if (workers.has(name)) {
    throw new Error(`Worker '${name}' already registered`);
  }
  const worker = new Worker(name, processor, {
    connection: redisConnection,
    lockDuration: 120_000,
    stalledInterval: 30_000,
    ...opts,
  });
  workers.set(name, worker);
  return worker;
}

export async function shutdownWorkers() {
  await Promise.all(Array.from(workers.values()).map((w) => w.close()));
  await Promise.all(Array.from(queues.values()).map((q) => q.close()));
  await redisConnection.quit();
}
```

**Commit:** `feat(workers): bullmq queue registry + registerWorker helper`

## Task 2: Graceful Shutdown in index.ts

**File:** `src/index.ts` (vollständig)

```typescript
import { createApp } from './app';
import { logger } from './lib/logger';
import { shutdownWorkers } from './lib/queues';

const port = Number(process.env.PORT ?? 3001);
const app = createApp();

const server = app.listen(port, () => {
  logger.info({ port }, 'wirtschaft-server listening');
});

async function shutdown(signal: string) {
  logger.info({ signal }, 'shutdown signal received');
  server.close();
  await shutdownWorkers();
  logger.info('shutdown complete');
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
```

**Commit:** `feat(server): graceful shutdown with SIGTERM/SIGINT`

## Task 3: Test-Worker

**File:** `src/workers/test-worker.ts` (Platzhalter für Welle 2+3)

```typescript
import { Job } from 'bullmq';
import { registerWorker } from '../lib/queues';
import { logger } from '../lib/logger';

export const testWorker = registerWorker<{ message: string }>(
  'test-worker',
  async (job: Job<{ message: string }>) => {
    logger.info({ jobId: job.id, data: job.data }, 'test-worker running');
    return { processed: true, message: job.data.message };
  }
);
```

**Test:** `src/__tests__/lib/queues.test.ts`

```typescript
import { describe, it, expect, afterAll } from 'vitest';
import { getQueue, shutdownWorkers, registerWorker } from '../queues';
import { Job } from 'bullmq';

afterAll(async () => {
  await shutdownWorkers();
});

describe('queues', () => {
  it('queues and processes a job', async () => {
    let processed = false;
    const worker = registerWorker<{ msg: string }>('test-queue', async (job) => {
      processed = true;
      expect(job.data.msg).toBe('hello');
    });

    const queue = getQueue('test-queue');
    await queue.add('test', { msg: 'hello' });

    // Wait for processing
    await new Promise((r) => setTimeout(r, 500));
    expect(processed).toBe(true);

    await worker.close();
  });
});
```

**Commit:** `test(workers): basic queue + worker test`

## Verification Checklist

- [ ] `npm test -- queues.test.ts` PASSED
- [ ] `SIGTERM` triggert Graceful-Shutdown (test mit `kill -TERM $pid`)
- [ ] `defaultJobOpts` wird auf alle Queues angewendet
- [ ] Coverage ≥ 80% für queues.ts
