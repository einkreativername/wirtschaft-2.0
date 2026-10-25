import express, { type Express, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { requestIdMiddleware } from './middleware/requestId.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { createRateLimiter } from './middleware/rate-limit.js';
import { resolveAuthRateLimit } from './lib/authRateLimit.js';
import { corsOriginDelegate, getCorsOrigins } from './middleware/cors.js';
import { resolveTrustProxy } from './lib/trustProxy.js';
import authRouter from './routes/auth.js';
import userRouter from './routes/user.js';
import groupRouter from './routes/group.js';
import productRouter from './routes/product.js';
import geoRouter from './routes/geo.js';
import messageRouter from './routes/message.js';
import { cartRouter } from './routes/cart.js';
import { orderRouter } from './routes/order.js';
import { stripeWebhookRouter } from './routes/stripeWebhook.js';
import { pickupRouter } from './routes/pickup.js';
import { searchRouter } from './routes/search.js';
import { reviewRouter } from './routes/reviews.js';
import { favoriteRouter } from './routes/favorites.js';
import { notificationRouter } from './routes/notifications.js';
import { pushRouter } from './routes/push.js';
import { adminRouter } from './routes/admin.js';
import { edgeNodesAdminRouter, edgeNodesMunicipalRouter } from './routes/edgeNodes.js';
import { publicRouter } from './routes/public.js';
import { municipalRouter } from './routes/municipal.js';
import { newsletterRouter, adminNewsletterRouter } from './routes/newsletter.js';
import { logger } from './lib/logger.js';
import { getLiveness, getReadiness } from './lib/health.js';

export const APP_NAME = 'wirtschaft-server';
export const APP_VERSION = '0.1.0';

// Production-mode warning: explicit CORS_ALLOWED_ORIGINS required
if (process.env.NODE_ENV === 'production' && getCorsOrigins().length === 0) {
  logger.warn(
    '⚠️  CORS_ALLOWED_ORIGINS is empty in production. Public cross-origin requests will be blocked. *.orb.local is allowed only with CORS_ALLOW_ORB_LOCAL=true (default false in production). Set CORS_ALLOWED_ORIGINS=https://your-frontend.com',
  );
}

export function createApp(): Express {
  const startTime = Date.now();
  const app = express();
  // Hinter nginx: TRUST_PROXY=1, sonst eine gemeinsame Rate-Limit-IP und
  // ERR_ERL_UNEXPECTED_X_FORWARDED_FOR. Default bleibt aus.
  app.set('trust proxy', resolveTrustProxy());

  // Security-Middleware (helmet sets CSP, HSTS, X-Frame-Options, etc.)
  // Production: full CSP mit strict-dynamic + nonce, Map-Tiles via OpenFreeMap
  app.use(
    helmet({
      contentSecurityPolicy:
        process.env.NODE_ENV === 'production'
          ? {
              directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'unsafe-inline'"], // Vite inline-scripts (could be tightened with nonce)
                styleSrc: ["'self'", "'unsafe-inline'"], // Tailwind + shadcn inline-styles
                // Welle #P.8: MapTiler + OpenFreeMap + Nominatim erlaubt
                imgSrc: ["'self'", 'data:', 'blob:', 'https:', 'https://api.maptiler.com', 'https://cloud.maptiler.com'],
                fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
                connectSrc: ["'self'", 'https://tiles.openfreemap.org', 'https://nominatim.openstreetmap.org', 'https://api.maptiler.com', 'https://cloud.maptiler.com'],
                workerSrc: ["'self'", 'blob:'],
                frameAncestors: ["'none'"],
                baseUri: ["'self'"],
                formAction: ["'self'"],
                upgradeInsecureRequests: [],
              },
            }
          : false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: false, // allow map-tiles from external origin
    }),
  );
  // Production-safe CORS-Whitelist (env-basiert)
  // In test env we use the simple `cors({ credentials: true })` because some cors options
  // can deadlock supertest. Production uses the whitelist from CORS_ALLOWED_ORIGINS.
  if (process.env.NODE_ENV === 'test') {
    app.use(cors({ credentials: true, origin: true }));
  } else {
    app.use(
      cors({
        origin: corsOriginDelegate,
        credentials: true,
      }),
    );
  }
  // Stripe-Webhook (raw body, signature-verified) — VOR express.json()
  // damit der raw body für die signature-verification nicht durch express.json() geparst wird
  app.use('/', stripeWebhookRouter);

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  // Custom Middleware
  app.use(requestIdMiddleware);

  // Health-Endpoints (#P.9)
  // Liveness: process up only (no dependency checks)
  app.get('/health', (_req: Request, res: Response) => {
    res.json(getLiveness(APP_NAME));
  });

  // Readiness: Postgres + Redis must be reachable → 200 ready / 503 not_ready
  app.get('/health/ready', async (_req: Request, res: Response) => {
    const body = await getReadiness({
      service: APP_NAME,
      version: APP_VERSION,
      startTime,
    });
    res.status(body.status === 'ready' ? 200 : 503).json(body);
  });

  // Auth-Routes: Default 10 req / 15min / IP (Brute-Force-Schutz).
  // AUTH_RATE_LIMIT_MAX und AUTH_RATE_LIMIT_WINDOW_MS überschreiben den Default.
  if (process.env.NODE_ENV !== 'test') {
    const authRateLimit = resolveAuthRateLimit();
    app.use('/auth', createRateLimiter(authRateLimit), authRouter);
  } else {
    app.use('/auth', authRouter);
  }

  // User-Routes (auth-required)
  app.use('/users', userRouter);

  // Group-Routes (auth-required, neue Architektur ADR-0007 Rev1)
  app.use('/groups', groupRouter);

  // Product-Routes (Marketplace, public + auth-required)
  app.use('/products', productRouter);

  // Geo-Routes (Geocoding + Map-Discovery, public)
  app.use('/', geoRouter);

  // Message-Routes (auth-required, IDOR-safe)
  app.use('/messages', messageRouter);

  // Cart-Routes (auth-required, Welle 5 Plan 04)
  app.use('/', cartRouter);

  // Order-Routes (auth-required, Welle 5 Plan 04)
  app.use('/', orderRouter);

  // Stripe-Webhook (raw body, no auth, signature-verified, Welle 5 Plan 04)
  // NOTE: Already mounted BEFORE express.json() — see line ~76
  // app.use('/', stripeWebhookRouter);  // ← moved up

  // Pickup-Location-Slot-Routes (auth-required, Welle 5 Plan 06)
  app.use('/', pickupRouter);

  // Search-Routes (public, Welle 5 Plan 03)
  app.use('/', searchRouter);

  // Review-Routes (Welle 7 Plan 02)
  app.use('/', reviewRouter);

  // Favorites-Routes (Welle 7 Plan 03)
  app.use('/', favoriteRouter);

  // Notification-Routes (Welle 8 Plan 02)
  app.use('/', notificationRouter);

  // Push-Subscription-Routes (auth-required, Welle 4 Plan 05)
  app.use('/', pushRouter);

  // Admin-Routes (ADMIN-only, Welle 6 Plan 01) — mount at /admin so auth middleware
  // does not intercept unrelated paths (would turn 404s into 401s).
  app.use('/admin', adminRouter);

  // Edge-Node-Health (Welle 11 #11-1) — full paths in router, mount at root
  app.use('/', edgeNodesAdminRouter);
  app.use('/', edgeNodesMunicipalRouter);

  // Public routes (no auth) — beta signup, public status
  app.use('/', publicRouter);
  // Newsletter (Welle 11 #11-5) — public subscribe/verify/unsubscribe
  app.use('/', newsletterRouter);
  // Admin newsletter stats (mount at /admin/newsletter so the requireRole('ADMIN')
  // middleware chain doesn't intercept unrelated requests like /municipal/*)
  app.use('/admin/newsletter', adminNewsletterRouter);

  // Municipal dashboard (MUNICIPAL | ADMIN)
  app.use('/municipal', municipalRouter);

  // 404-Handler
  app.use(notFoundHandler);

  // Zentraler Error-Handler
  app.use(errorHandler);

  return app;
}
