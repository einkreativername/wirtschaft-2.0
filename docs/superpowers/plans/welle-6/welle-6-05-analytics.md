# Welle 6 Plan 05: Analytics-Tracker + Aggregator-Worker

> **Status:** Draft | **Aufwand:** 1.5 Tage

## Goal

Browser-Tracker für User-Behavior + Aggregator-Worker für Pre-Aggregation in eigene Tabellen.

## Architecture

```
src/lib/analytics/
├── tracker.ts          # Browser-Tracker (auto-page-view, click-events)
├── events.ts           # Event-Type-Definitions
├── queries.ts          # useTrackEvent, useAnalytics
└── __tests__/

src/workers/analytics-aggregator.ts  # BullMQ-Worker (Welle 3)
```

## Task 1: Browser-Tracker

**Files:**
- Create: `src/lib/analytics/tracker.ts`
- Create: `src/lib/analytics/__tests__/tracker.test.ts`

**tracker.ts (Skizze):**
```typescript
type EventType = 'page_view' | 'click' | 'search' | 'add_to_cart' | 'begin_checkout' | 'complete_order' | 'producer_view' | 'product_view';

interface EventPayload {
  event: EventType;
  properties?: Record<string, any>;
}

let queue: EventPayload[] = [];
let flushTimer: number | null = null;

export function trackEvent(event: EventType, properties?: Record<string, any>) {
  queue.push({ event, properties });
  if (queue.length >= 10) flush();
  else if (!flushTimer) flushTimer = window.setTimeout(flush, 30_000);
}

async function flush() {
  if (queue.length === 0) return;
  const events = [...queue];
  queue = [];
  if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
  try {
    await fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events, batch: true }),
      keepalive: true,
    });
  } catch (err) {
    console.warn('analytics flush failed', err);
  }
}

export function trackPageView() {
  trackEvent('page_view', { path: location.pathname, referrer: document.referrer });
}

export function trackClick(element: string, properties?: any) {
  trackEvent('click', { element, ...properties });
}

// Auto-Init
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', flush);
  // Track initial page view
  trackPageView();
}
```

**Tests:**
- trackEvent: adds to queue
- flush: sends to /api/analytics/track
- trackPageView: captures path + referrer
- beforeunload: triggers flush

## Task 2: React-Hook (useTrack)

**Files:**
- Create: `src/lib/analytics/useTrack.ts`

```typescript
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackPageView } from './tracker';

export function usePageViewTracking() {
  const location = useLocation();
  useEffect(() => {
    trackPageView();
  }, [location.pathname]);
}
```

**Verwendung in App.tsx:**
```tsx
function App() {
  usePageViewTracking(); // Tracks every route change
  // ...
}
```

## Task 3: Aggregator-Worker (Welle 3, hier nur Hook)

**Files:**
- Modify: `src/workers/analytics-aggregator.ts` (aus Welle 3)
- Create: `src/lib/analytics/aggregations.ts` (Server-seitig)

**aggregations.ts (Skizze):**
```typescript
// Aggregation-Jobs: hourly
export async function aggregateHourly() {
  // 1. Count events by type for last hour
  const { rows } = await db.execute(sql`
    SELECT event, count(*) as count
    FROM analytics_events
    WHERE created_at > now() - interval '1 hour'
    GROUP BY event
  `);
  // 2. Insert into analytics_aggregates
  for (const row of rows) {
    await db.insert(analyticsAggregates).values({
      bucket: 'hourly',
      event: row.event,
      count: row.count,
      periodStart: new Date(Date.now() - 3600000),
    });
  }
}
```

## Task 4: Admin-Analytics-Dashboard

**Files:**
- Create: `src/pages/admin/Analytics.tsx`
- Create: `src/components/admin/AnalyticsChart.tsx`
- Create: `src/components/admin/KPIDisplay.tsx`

**Features:**
- 7 KPI-Karten (User-Aktivität, Page-Views, Cart-Conversions, etc.)
- Recharts für Trends
- Time-Range-Selector (24h, 7d, 30d)

## Definition of Done

- [ ] Browser-Tracker (auto-page-view, click)
- [ ] Server-Endpoint /api/analytics/track (aus Welle 2)
- [ ] Aggregator-Worker (aus Welle 3)
- [ ] Admin-Analytics-Dashboard
- [ ] Tests: ≥ 70% Coverage
- [ ] All Quality-Gates PASSED
