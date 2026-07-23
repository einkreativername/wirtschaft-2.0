import * as Sentry from '@sentry/react';
import {
  createRoutesFromChildren,
  matchRoutes,
  useLocation,
  useNavigationType,
} from 'react-router-dom';
import { useEffect } from 'react';

/**
 * initSentry — initializes Sentry error-tracking + performance-monitoring.
 *
 * Only loads in Production AND with VITE_SENTRY_DSN env-var set.
 * Skips entirely in dev/test to avoid noise.
 *
 * Bundle-Impact: Sentry ist ~50KB gzipped, nur in Production geladen.
 */
export function initSentry() {
  const dsn = (import.meta.env['VITE_SENTRY_DSN'] as string | undefined) ?? '';
  const env = (import.meta.env['MODE'] as string | undefined) ?? 'development';

  if (env !== 'production' || !dsn) {
    return;
  }

  Sentry.init({
    dsn,
    environment: env,
    release: (import.meta.env['VITE_RELEASE'] as string | undefined) ?? 'unknown',
    tracesSampleRate: 0.1,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 1.0,
    integrations: [
      Sentry.reactRouterV6BrowserTracingIntegration({
        useEffect,
        useLocation,
        useNavigationType,
        createRoutesFromChildren,
        matchRoutes,
      }),
      Sentry.replayIntegration(),
    ],
    beforeSend(event) {
      // Strip cookies (DSGVO)
      if (event.request?.cookies) {
        delete event.request.cookies;
      }
      return event;
    },
    ignoreErrors: ['ResizeObserver loop limit exceeded', 'Network request failed'],
  });
}

/**
 * captureException — manuelles Error-Reporting (z.B. in try/catch).
 */
export function captureException(err: unknown, context?: Record<string, unknown>) {
  if (context) {
    Sentry.captureException(err, { extra: context });
  } else {
    Sentry.captureException(err);
  }
}
