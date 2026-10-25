import './load-env.js';
import { createApp } from './app.js';
import { logger } from './lib/logger.js';
import { shutdownWorkers } from './lib/queues.js';
import { loadWorkers } from './workers/index.js';
import { initWebSocket } from './lib/websocket.js';

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? '0.0.0.0';
const app = createApp();

const server = app.listen(port, host, () => {
  logger.info(
    { port, host, service: 'wirtschaft-server', env: process.env.NODE_ENV ?? 'development' },
    `wirtschaft-server listening on ${host}:${port}`,
  );
  logger.info(`Health:     http://localhost:${port}/health`);
  logger.info(`Readiness:  http://localhost:${port}/health/ready`);

  // Welle 9-03: WebSocket-Server an gleicher HTTP-Instanz
  initWebSocket(server);
});

// Workers beim Start registrieren
loadWorkers().catch((err) => {
  logger.error({ err: (err as Error).message }, 'failed to load workers');
});

// Graceful-Shutdown
let shuttingDown = false;
const shutdown = async (signal: string): Promise<void> => {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'shutdown signal received');

  // 1. HTTP-Server schließen (keine neuen Connections)
  server.close((err) => {
    if (err) logger.error({ err: err.message }, 'http server close error');
    else logger.info('http server closed');
  });

  // 2. Workers + Queues + Redis-Connection
  try {
    await shutdownWorkers();
  } catch (err) {
    logger.error({ err: (err as Error).message }, 'workers shutdown error');
  }

  logger.info('shutdown complete');
  // 3. Force-exit nach kurzer Verzögerung
  setTimeout(() => process.exit(0), 100).unref();
};

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
