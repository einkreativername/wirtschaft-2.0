import type { Job } from 'bullmq';
import { registerWorker } from '../lib/queues.js';
import { logger } from '../lib/logger.js';

interface TestJobData {
  message: string;
}

/**
 * Test-Worker (Platzhalter für Welle 2+3-Worker).
 * Aktuell: loggt nur die Message und returns Status.
 * Welle 2: durch richtige Domain-Worker ersetzt (email, push, etc.)
 */
export const testWorker = registerWorker<TestJobData>(
  'test-worker',
  async (job: Job<TestJobData>) => {
    logger.info({ jobId: job.id, data: job.data }, 'test-worker running');
    return { processed: true, message: job.data.message, ts: Date.now() };
  },
);
