import { createApp } from './app.js';
import { logger } from './lib/logger.js';

const port = Number(process.env.PORT ?? 3001);
const app = createApp();

const server = app.listen(port, () => {
  logger.info(
    { port, service: 'wirtschaft-server', env: process.env.NODE_ENV ?? 'development' },
    `${'wirtschaft-server'} listening on :${port}`,
  );
  logger.info(`Health:     http://localhost:${port}/health`);
  logger.info(`Readiness:  http://localhost:${port}/health/ready`);
});

// Graceful shutdown
const shutdown = (signal: string) => {
  logger.info({ signal }, 'Shutting down gracefully...');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
