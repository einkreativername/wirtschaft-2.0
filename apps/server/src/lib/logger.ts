import pino from 'pino';

const LOG_LEVEL = process.env.LOG_LEVEL ?? 'info';
const NODE_ENV = process.env.NODE_ENV ?? 'development';

/**
 * Pino-Logger für wirtschaft-server.
 *
 * - Production: JSON-Format (für Sentry/Log-Aggregation)
 * - Development: Pretty-Print (lesbar im Terminal)
 */
export const logger = pino({
  level: LOG_LEVEL,
  ...(NODE_ENV === 'development' ? {
    transport: {
      target: 'pino-pretty',
      options: { colorize: true, translateTime: 'HH:MM:ss.l' },
    },
  } : {}),
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'password',
      'passwordHash',
      'token',
      'tokenHash',
      '*.password',
      '*.passwordHash',
      '*.token',
      '*.tokenHash',
    ],
    censor: '[REDACTED]',
  },
});
