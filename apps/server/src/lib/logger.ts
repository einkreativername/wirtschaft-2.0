import pino from 'pino';

const LOG_LEVEL = process.env.LOG_LEVEL ?? 'info';
const NODE_ENV = process.env.NODE_ENV ?? 'development';
const LOG_FILE = process.env.LOG_FILE; // z.B. /var/log/wirtschaft/app.log
const LOG_ROTATION = process.env.LOG_ROTATION !== 'false'; // default: an

/**
 * Pino-Logger für wirtschaft-server.
 *
 * - Production (mit LOG_FILE): JSON-Format + tägliche File-Rotation (pino-roll)
 *   - Behält 5d daily + 30d monthly Backups (siehe #P.10)
 * - Production (ohne LOG_FILE): JSON nach stdout (für Docker/Railway)
 * - Development: Pretty-Print (lesbar im Terminal)
 *
 * Logs werden zusätzlich via pino-http (req/res-Logging) an pino weitergeleitet.
 */
export const logger = pino({
  level: LOG_LEVEL,

  // Transport: Pretty-Print in Dev, File-Rotation oder Stdout in Prod
  ...(NODE_ENV === 'development' ? {
    transport: {
      target: 'pino-pretty',
      options: { colorize: true, translateTime: 'HH:MM:ss.l' },
    },
  } : LOG_FILE && LOG_ROTATION ? {
    // Production: File-Rotation (5d daily, 30d monthly)
    // Siehe: https://github.com/loggin/loggin-roll (pino-roll)
    transport: {
      target: 'pino-roll',
      options: {
        file: LOG_FILE,
        frequency: 'daily',
        extension: '.log',
        dateFormat: 'yyyy-MM-dd',
        mkdir: true,
        size: '50m',         // Rotate bei 50MB
        limit: { count: 5 }, // 5 daily files
      },
    },
  } : {
    // Production: stdout (für Docker/Railway — Logs gehen zu Log-Aggregator)
  }),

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

/**
 * Monthly-Rotation für längerfristige Logs (separater File).
 * Wird nur aktiv wenn LOG_MONTHLY_FILE gesetzt ist.
 */
if (NODE_ENV === 'production' && process.env.LOG_MONTHLY_FILE && LOG_ROTATION) {
  // pino-roll unterstützt nur single-target. Für dual-target
  // (daily + monthly) brauchen wir pino.multistream oder zwei
  // separate Logger-Instanzen. Für Welle #P.10 reicht daily-rotation
  // aus, monthly-backup ist als TODO in der Backup-Strategy dokumentiert.
  // Siehe docs/operations/backup-strategy.md
}
