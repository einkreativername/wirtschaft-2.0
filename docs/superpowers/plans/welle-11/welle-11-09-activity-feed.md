# Welle 11 Plan 09: Producer-Group-Activity-Feed

> **Status:** Draft
> **Aufwand:** 1 Tag
> **Spec:** 11-9 User-Engagement-Plus

## Goal

Group-Activity-Feed: chronologische Liste aller wichtigen Events (neues Produkt, Review erhalten, Order erhalten, Milestone).

## Was fehlt

- Tabelle `activity_events` (id, groupId, type, payload, dedupeKey, visibility, createdAt)
- Backend: `activityService.record()` (idempotent über dedupeKey)
- Backend: Trigger in productService, reviewService, orderService
- Frontend: GroupDashboard Tab "Aktivität" mit Infinite-Scroll
- Realtime-WebSocket-Push

## Event-Typen

| Type | Trigger | Payload |
|------|---------|---------|
| `product_created` | productService.create | `{ productId, name }` |
| `product_updated` | productService.update | `{ productId, changes }` |
| `review_received` | reviewService.create | `{ reviewId, rating, productId }` |
| `order_received` | orderService.create | `{ orderId, totalCents }` |
| `milestone_orders_100` | orderService nach 100 Orders | `{ count: 100 }` |
| `milestone_reviews_50` | reviewService nach 50 Reviews | `{ count: 50 }` |

## Schema (Migration 0025)

```sql
CREATE TABLE wirtschaft2.activity_events (
  id BIGSERIAL PRIMARY KEY,
  group_id BIGINT NOT NULL REFERENCES wirtschaft2.groups(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  dedupe_key VARCHAR(100),  -- UNIQUE per (groupId, type, dedupeKey)
  visibility VARCHAR(20) NOT NULL DEFAULT 'PUBLIC',  -- PUBLIC, FOLLOWERS, PRIVATE
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_activity_group_created ON wirtschaft2.activity_events(group_id, created_at DESC);
CREATE UNIQUE INDEX idx_activity_dedupe ON wirtschaft2.activity_events(group_id, type, dedupe_key) WHERE dedupe_key IS NOT NULL;
```

## Backend

```typescript
// activityService.ts
export const activityService = {
  async record(groupId, type, payload, opts: { dedupeKey?: string; visibility?: 'PUBLIC' | 'FOLLOWERS' | 'PRIVATE' } = {}) {
    // INSERT ... ON CONFLICT (group_id, type, dedupe_key) DO NOTHING
  },
  async listForGroup(groupId, opts: { limit, before }) {
    // SELECT * WHERE group_id = ? ORDER BY created_at DESC LIMIT ?
  },
};
```

## Frontend

- GroupDashboard Tab "Aktivität"
- Infinite-Scroll (TanStack Query useInfiniteQuery)
- Realtime-Update via WebSocket
- Event-Cards mit Icon + Beschreibung
- Filter: type, dateRange

## Acceptance

- [ ] Migration 0025 idempotent
- [ ] Trigger in productService, reviewService, orderService
- [ ] Activity-List mit Pagination
- [ ] Realtime-Update (WebSocket-Event `group:activity`)
- [ ] Infinite-Scroll
- [ ] Tests grün
