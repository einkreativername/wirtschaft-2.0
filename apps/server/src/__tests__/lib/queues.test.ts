import { describe, it, expect, afterAll } from 'vitest';
import type { Job } from 'bullmq';

// REDIS_URL wird via test-setup.ts gesetzt
if (!process.env.REDIS_URL) {
  process.env.REDIS_URL = 'redis://192.168.1.154:6379';
}

const { getQueue, registerWorker, shutdownWorkers, defaultJobOpts } = await import('../../lib/queues.js');

describe('queues + workers', () => {
  afterAll(async () => {
    await shutdownWorkers();
  });

  it('defaultJobOpts has retry-config', () => {
    expect(defaultJobOpts.attempts).toBe(3);
    expect(defaultJobOpts.backoff?.type).toBe('exponential');
  });

  it('queues a job and worker processes it', async () => {
    const queueName = `test-queue-${Date.now()}`;
    let processed = false;
    let receivedData: { msg: string } | undefined;

    const worker = registerWorker<{ msg: string }>(queueName, async (job: Job<{ msg: string }>) => {
      processed = true;
      receivedData = job.data;
      return { done: true };
    });

    const queue = getQueue(queueName);
    await queue.add('test-job', { msg: 'hello-bullmq' });

    // Wait for processing (BullMQ-Poll-Interval)
    await new Promise((r) => setTimeout(r, 1500));

    expect(processed).toBe(true);
    expect(receivedData?.msg).toBe('hello-bullmq');

    await worker.close();
  });

  it('getQueue returns same instance on second call (singleton)', () => {
    const name = `singleton-test-${Date.now()}`;
    const a = getQueue(name);
    const b = getQueue(name);
    expect(a).toBe(b);
  });

  it('registerWorker throws on duplicate registration', () => {
    const name = `dup-worker-${Date.now()}`;
    registerWorker(name, async () => 'ok');
    expect(() => registerWorker(name, async () => 'ok2')).toThrow(/already registered/);
  });
});
