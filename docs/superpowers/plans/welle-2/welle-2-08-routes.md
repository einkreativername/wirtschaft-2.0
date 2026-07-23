# Welle 2 Plan 08: Routes (HTTP→Service-Mapping für alle Module)

> **Status:** Draft | **Repo:** wirtschaft-server | **Aufwand:** 1 Tag
> **Spec:** `docs/superpowers/specs/welle-2/README.md` (Modul 8)

## Goal

Alle Domain-Module in `app.ts` mounten, sodass die kompletten ~50 Endpoints aus dem Konzept verfügbar sind.

## Architecture

```
src/routes/
├── auth.ts          (Welle 1 + 2-01)
├── user.ts          (Welle 2-01)
├── profile.ts       (Welle 2-01)
├── admin.ts         (Welle 2-01)
├── catalog.ts       (Welle 2-02)
├── pickup.ts        (Welle 2-03)
├── geo.ts           (Welle 2-04)
├── order.ts         (Welle 2-05)
├── payments.ts      (Welle 2-05)
├── marketing.ts     (Welle 2-06)
├── notifications.ts (Welle 2-07)
└── uploads.ts       (Bucket 05, schon da)
```

## Task 1: Routes-File pro Modul

**Files:**
- Create: `src/routes/user.ts`
- Create: `src/routes/profile.ts`
- Create: `src/routes/admin.ts`
- Modify: `src/routes/catalog.ts` (volle Liste)
- Modify: `src/routes/pickup.ts` (volle Liste)
- Modify: `src/routes/geo.ts` (volle Liste)
- Modify: `src/routes/order.ts` (volle Liste)
- Create: `src/routes/payments.ts`
- Modify: `src/routes/marketing.ts`
- Modify: `src/routes/notifications.ts`

## Task 2: app.ts (alle Routes mounten)

**File:** `src/app.ts` (vollständig)

```typescript
import express from 'express';
import { requestIdMiddleware } from './middleware/requestId';
import { errorHandler } from './middleware/error';
import { metricsMiddleware, register } from './middleware/metrics';

import authRoutes from './routes/auth';
import userRoutes from './routes/user';
import profileRoutes from './routes/profile';
import adminRoutes from './routes/admin';
import catalogRoutes from './routes/catalog';
import pickupRoutes from './routes/pickup';
import geoRoutes from './routes/geo';
import orderRoutes from './routes/order';
import paymentRoutes from './routes/payments';
import marketingRoutes from './routes/marketing';
import notificationRoutes from './routes/notifications';
import uploadRoutes from './routes/uploads';
import { authRateLimiter, globalRateLimiter } from './middleware/rateLimiter';

export function createApp() {
  const app = express();

  // ── Global Middleware ────────────────────────────────────────
  app.use(requestIdMiddleware);
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(globalRateLimiter);
  app.use(metricsMiddleware);

  // ── Health + Metrics ─────────────────────────────────────────
  app.get('/health', (_, res) => res.json({ status: 'ok' }));
  app.get('/metrics', (_, res) => res.send(register.metrics()));

  // ── Public Routes (kein Auth) ────────────────────────────────
  app.use('/auth', authRateLimiter, authRoutes);
  app.use('/api/marketing', marketingRoutes); // Beta-Signup
  app.use('/api/geo', geoRoutes); // Public Map-Data
  app.use('/api/uploads', uploadRoutes); // Public Image-Serve

  // ── Authenticated Routes ─────────────────────────────────────
  app.use('/api/user', userRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/payments', paymentRoutes); // Webhook-Endpoint public (Stripe-Signature)

  // ── Producer Routes ──────────────────────────────────────────
  app.use('/api/catalog', catalogRoutes); // Mixed (Public-Read + Producer-Write)
  app.use('/api/pickup', pickupRoutes);

  // ── Admin Routes ─────────────────────────────────────────────
  app.use('/api/admin', adminRoutes);

  // ── Error Handler (must be last) ─────────────────────────────
  app.use(errorHandler);

  return app;
}
```

## Task 3: OpenAPI-Dokumentation generieren

**Files:**
- Modify: `openapi.yaml` (oder via zod-to-openapi)

**Strategie:** Wir nutzen `zod-to-openapi` (oder `@asteasolutions/zod-to-openapi`), um aus den Zod-Schemas eine OpenAPI-Spec zu generieren. Das wird in `scripts/generate-openapi.ts` gemacht.

```bash
npx tsx scripts/generate-openapi.ts > openapi.yaml
```

**Spec ablegen in `wirtschaft-server/openapi.yaml`**, sodass die Webapp daraus TypeScript-Types generieren kann.

## Task 4: Tests (supertest)

**Files:**
- Create: `tests/integration/routes.test.ts` (pro Route-File ein Sub-Test)
- Modify: `tests/integration/api.test.ts` (End-to-End-Flows)

**Beispiel-Integration-Test:**
```typescript
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { db } from '../db/client';
import { users } from '../db/schema-user';

let app: ReturnType<typeof createApp>;
let producerToken: string;
let consumerToken: string;
let producerId: bigint;

beforeAll(async () => {
  app = createApp();
  // Setup: register users, get tokens
  // ...
});

afterAll(async () => {
  // Cleanup
  await db.delete(users);
});

describe('Catalog API End-to-End', () => {
  it('Producer creates product → Consumer finds it via search', async () => {
    // 1. Create product as producer
    const createRes = await request(app)
      .post('/api/catalog/products')
      .set('Authorization', `Bearer ${producerToken}`)
      .send({ name: 'Tomaten', price: 3.50, unit: 'kg', quantity: 10, category: 'Gemüse' });
    expect(createRes.status).toBe(201);
    const productId = createRes.body.id;

    // 2. Search as consumer
    const searchRes = await request(app)
      .get('/api/geo/search/products?q=Tomaten')
      .set('Authorization', `Bearer ${consumerToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.some((p: any) => p.id === productId)).toBe(true);
  });
});
```

## Definition of Done

- [ ] Alle 12 Route-Files implementiert
- [ ] app.ts mounted alle Routes korrekt
- [ ] OpenAPI-Spec generiert
- [ ] Integration-Tests: pro Route-File + End-to-End-Flow
- [ ] All Quality-Gates PASSED
- [ ] `curl http://localhost:3001/health` returns 200
- [ ] `curl http://localhost:3001/metrics` returns Prometheus-Format
