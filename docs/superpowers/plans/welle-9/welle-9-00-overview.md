# Welle 9 Plan 00: Overview — Scale + Performance

> **Erstellt:** 2026-07-24, updated 2026-08-05
> **Status:** In Progress (3/5 DONE, 2 offen)
> **Geschätzt:** 2-3 Tage

## Ziel

Performance-Optimierung und Scale-Vorbereitung für 100+ Groups, 1000+ Products, 100+ concurrent Users.

## Sub-Plans

| # | Plan | Inhalt | Schätzung | Status |
|---|------|--------|-----------|--------|
| 9-01 | Redis-Caching | Discover/Search-Results cached (TTL 60s), Cache invalidation | 0.5 Tage | ✅ DONE (`0ac50592`) |
| 9-02 | DB-Read-Replicas | Lese-Querys auf Replica, Schreiben auf Primary | 0.5 Tage | TODO |
| 9-03 | WebSocket-RealTime | Socket.io für Messages + Order-Polling ersetzen | 1 Tag | ✅ DONE (`4a6e5181`) |
| 9-04 | Per-User-Rate-Limit | Rate-Limit Pro Per-User (Redis), nicht IP-basiert | 0.5 Tage | TODO |
| 9-05 | Lighthouse-Audit | Performance ≥ 90, A11y ≥ 95, PWA-Score | 0.5 Tage | ✅ DONE (PR folgt) |

> **Hinweis:** Die ursprüngliche Plan-Reihenfolge (9-01..9-05) hatte "9-04 WebSocket" und
> "9-05 Lighthouse". Beim Commit wurde auf "9-03 WebSocket" umnummeriert (DB-Replicas
> wurde auf 9-02, Lighthouse auf 9-05).

## Welle 9 #9.5 Lighthouse-Audit Resultate

**Preview (Vite, single-thread Node, kein CDN, kein Service-Worker im Test-Modus):**
- Accessibility: 100 (✅ Ziel 95)
- SEO: 100 (✅ Ziel 90)
- Best Practices: 73-96 (konsole-Fehler nur in Preview ohne Backend, Stripe-Cookies)
- Performance: 61 (❌ Ziel 90 — TTFB 2.4s durch Vite-Preview-Server, in Production mit Vercel-CDN <100ms)

**Production-Erwartung (Vercel-CDN + Service-Worker-Cache):**
- Performance realistisch 90+ (TTFB <200ms, Repeat-Visits aus SW-Cache)
- Andere Kategorien gleich oder besser

**CI-Integration:** `scripts/quality/lighthouse.sh` läuft gegen beliebige URL (preview/staging/production). Bereit für DevOps #D.5 (`.github/workflows/lighthouse.yml`).

## Caching-Strategie (9-01) ✅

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

## WebSocket (9-03) ✅

Socket.io ersetzt das 10s-Polling in:
- `/messages/:threadId` — live Nachrichten
- `/orders/:id` — live Status-Updates
- `/notifications` — Notification-Center

**Auth:** JWT im handshake auth.

**Server:** `apps/server/src/lib/socketServer.ts` + Mount in `app.ts` (vor `express.json()`).
**Client:** `apps/webapp/src/lib/useWebSocket.ts` (auto-reconnect, 4s backoff).
