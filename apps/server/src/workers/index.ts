/**
 * Worker-Registry: importiert + registriert alle Worker beim App-Start.
 *
 * Usage: import './workers/index.js' in src/index.ts
 */

import { logger } from '../lib/logger.js';

const registeredWorkers: string[] = [];

// Registriere alle Worker (aktuell nur test-worker, Welle 2+3 erweitern)
// eslint-disable-next-line @typescript-eslint/no-unused-vars
async function loadWorkers(): Promise<void> {
  // Dynamic-Import um circular-deps zu vermeiden
  const { testWorker } = await import('./test-worker.js');
  registeredWorkers.push('test-worker');
  logger.info({ workers: registeredWorkers }, 'workers registered');
  // Reference to keep import
  void testWorker;
}

export { loadWorkers };
