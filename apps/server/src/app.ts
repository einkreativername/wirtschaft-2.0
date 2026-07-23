import express, { type Express, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { requestIdMiddleware } from './middleware/requestId.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import authRouter from './routes/auth.js';
import userRouter from './routes/user.js';
import groupRouter from './routes/group.js';
import productRouter from './routes/product.js';
import geoRouter from './routes/geo.js';

export const APP_NAME = 'wirtschaft-server';
export const APP_VERSION = '0.1.0';

export function createApp(): Express {
  const startTime = Date.now();
  const app = express();

  // Security-Middleware
  app.use(helmet());
  app.use(cors({ credentials: true })); // credentials: true für HttpOnly-Cookies
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  // Custom Middleware
  app.use(requestIdMiddleware);

  // Health-Endpoints
  app.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: APP_NAME });
  });

  app.get('/health/ready', (_req: Request, res: Response) => {
    res.json({
      service: APP_NAME,
      version: APP_VERSION,
      uptime: Math.floor((Date.now() - startTime) / 1000),
      env: process.env.NODE_ENV ?? 'development',
    });
  });

  // Auth-Routes (öffentlich)
  app.use('/auth', authRouter);

  // User-Routes (auth-required)
  app.use('/users', userRouter);

  // Group-Routes (auth-required, neue Architektur ADR-0007 Rev1)
  app.use('/groups', groupRouter);

  // Product-Routes (Marketplace, public + auth-required)
  app.use('/products', productRouter);

  // Geo-Routes (Geocoding + Map-Discovery, public)
  app.use('/', geoRouter);

  // 404-Handler
  app.use(notFoundHandler);

  // Zentraler Error-Handler
  app.use(errorHandler);

  return app;
}
