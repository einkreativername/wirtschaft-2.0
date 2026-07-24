# Welle 7 Plan 04: Order-Status-History + Timeline

> **Status:** Draft
> **Aufwand:** 0.5 Tage

## Goal

Die aktuelle Order-Timeline in `OrderDetailPage` nutzt nur `createdAt`, `confirmedAt`, `completedAt`, `canceledAt`. Für PREPARING und READY gibt es keine Timestamps. Das wird mit einer `order_status_history`-Tabelle + Trigger gefixt.

## Schema (Migration 0019)

```sql
CREATE TABLE IF NOT EXISTS wirtschaft2.order_status_history (
  id          BIGSERIAL PRIMARY KEY,
  order_id    BIGINT NOT NULL REFERENCES wirtschaft2.orders(id) ON DELETE CASCADE,
  status      VARCHAR(32) NOT NULL,
  event       VARCHAR(32) NOT NULL, -- CONFIRM, START_PREPARING, MARK_READY, COMPLETE, CANCEL, REFUND
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by  BIGINT REFERENCES wirtschaft2.users(id)
);

CREATE INDEX idx_order_status_history_order_id ON wirtschaft2.order_status_history(order_id);
```

## Trigger

Nach jedem `PATCH /orders/:id/status` → INSERT in `order_status_history`.

## Backend

### orderService.patchStatus erweitern

```typescript
// Nach erfolgreichem Status-Update:
await db.insert(orderStatusHistory).values({
  orderId: orderId,
  status: newStatus,
  event: event,
  createdBy: userId,
});
```

## Frontend

### OrderDetailPage Timeline updaten

- Aktuell: nur 4 Stati mit Icons
- Neu: alle 7 Stati mit echten Timestamps aus `order_status_history`
- Timeline-Komponente: alle Schritte mit Zeitstempel + Producer-Avatar
