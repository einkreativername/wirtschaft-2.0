# Welle 9 Plan 00: Overview — Scale + Performance

> **Erstellt:** 2026-07-24
> **Status:** Future / Draft
> **Geschätzt:** 2-3 Tage

## Ziel

Performance-Optimierung und Scale-Vorbereitung für 100+ Groups, 1000+ Products, 100+ concurrent Users.

## Sub-Plans

| # | Plan | Inhalt | Schätzung |
|---|------|--------|-----------|
| 9-01 | Redis-Caching | Discover/Search-Results cached (TTL 60s), Cache invalidation | 0.5 Tage |
| 9-02 | DB-Read-Replicas | Lese-Querys auf Replica, Schreiben auf Primary | 0.5 Tage |
| 9-03 | API-Rate-Limit-Pro | Per-User-Rate-Limits (Redis, statt IP-basiert) | 0.5 Tage |
| 9-04 | WebSocket-RealTime | Socket.io für Messages + Order-Polling ersetzen | 1 Tag |
| 9-05 | Lighthouse-Audit | Performance ≥ 80, A11y ≥ 90, PWA-Score | 0.5 Tage |

## Caching-Strategie (9-01)

```
Redis Keys:
  discover:{lat}:{lng}:{radiusKm}  → TTL 60s
  search:{hash(query)}              → TTL 30s
  group:{id}:stats                 → TTL 5min
  product:{id}:rating              → TTL 1min

Invalidation:
  Neue Bestellung → invalidate group:{id}:stats
  Review erstellt → invalidate product:{id}:rating
  Produkt aktualisiert → invalidate search:* (flush pattern)
```

## WebSocket (9-04)

Socket.io ersetzt das 10s-Polling in:
- `/messages/:threadId` — live Nachrichten
- `/orders/:id` — live Status-Updates
- `/notifications` — Notification-Center

**Auth:** JWT im handshake auth.
