# Welle 8 Plan 03: Monitoring (Sentry + Prometheus + Grafana)

> **Status:** Draft | **Aufwand:** 1 Tag

## Goal

Error-Tracking + Metrics + Dashboards für 2.0-Production.

## Architecture

```
2.0-Server
  ↓
Sentry (Errors)
  ↓
Grafana Cloud (Metrics)
  - prom-client (Server)
  - /metrics Endpoint
  - Push to Grafana Cloud Prometheus
```

## Sentry-Setup

**Files:**
- `src/lib/sentry.ts` (Server-Init)
- `src/lib/sentry-web.ts` (Webapp-Init)
- `src/instrument.ts` (Next.js-Instrument, optional)

**Server:**
```typescript
import * as Sentry from '@sentry/node';

export function initSentry() {
  if (!process.env.SENTRY_DSN) return;
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV,
    tracesSampleRate: 0.1,
    profilesSampleRate: 0.1,
  });
}
```

**Webapp:**
```typescript
import * as Sentry from '@sentry/react';

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: import.meta.env.MODE,
  integrations: [Sentry.browserTracingIntegration()],
  tracesSampleRate: 0.1,
});
```

## Prometheus-Metrics (prom-client)

**Files:**
- Modify: `src/middleware/metrics.ts` (bereits in Welle 1)

**Metrics:**
- `http_requests_total{method, path, status}`
- `http_request_duration_seconds{method, path}`
- `db_query_duration_seconds{table, op}`
- `auth_login_attempts_total{result}`
- `orders_created_total{producer_id}`
- `payments_processed_total{status}`

**Endpoint:** `GET /metrics` (Prometheus-Format)

## Grafana-Dashboards

- **Platform-Health:** Request-Rate, Error-Rate, p99-Latency
- **Auth:** Login-Attempts, Success-Rate
- **Orders:** Created/min, Completed/min, Revenue/h
- **DB:** Connection-Pool, Query-Duration, Slow-Queries
- **Workers:** Job-Throughput, Failed-Jobs, Queue-Size

## Alerting (Grafana → Discord/Slack)

- Error-Rate > 5%: 🚨 Critical
- p99-Latency > 2s: ⚠️ Warning
- Queue-Size > 1000: ⚠️ Warning
- DB-Connections > 80% Pool: ⚠️ Warning

## Definition of Done

- [ ] Sentry Server-Init
- [ ] Sentry Webapp-Init
- [ ] prom-client Custom-Metrics
- [ ] /metrics Endpoint liefert Prometheus-Format
- [ ] Grafana-Dashboards (5 Stück)
- [ ] Alerts konfiguriert
- [ ] All Quality-Gates PASSED
