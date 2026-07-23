import express, { type Express, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';

export const APP_NAME = 'wirtschaft-server';
export const APP_VERSION = '0.1.0';

export function createApp(): Express {
  // Capture start-time when app is created (lazy, ermöglicht Test-Isolation)
  const startTime = Date.now();
  const app = express();

  // Security-Middleware
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  // Health-Check (Liveness)
  app.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: APP_NAME });
  });

  // Readiness-Check (mit Service-Info)
  app.get('/health/ready', (_req: Request, res: Response) => {
    res.json({
      service: APP_NAME,
      version: APP_VERSION,
      uptime: Math.floor((Date.now() - startTime) / 1000),
      env: process.env.NODE_ENV ?? 'development',
    });
  });

  return app;
}

// Start-Server (nur wenn direkt aufgerufen, nicht im Test)
if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT ?? 3001);
  createApp().listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`${APP_NAME} v${APP_VERSION} listening on :${port}`);
    // eslint-disable-next-line no-console
    console.log(`Health:     http://localhost:${port}/health`);
    // eslint-disable-next-line no-console
    console.log(`Readiness:  http://localhost:${port}/health/ready`);
  });
}
