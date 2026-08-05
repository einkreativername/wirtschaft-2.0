# Welle 9 Spec — Scale + Performance

> **Status:** In Progress (2/5 DONE, 3 offen)
> **Erstellt:** 2026-07-24, retro-erweitert 2026-08-05

## Scope

Performance-Optimierung und Scale-Vorbereitung für 100+ Groups, 1000+ Products, 100+ concurrent Users.

## Sub-Plans

| # | Plan | Status | Commits |
|---|------|--------|---------|
| 9-01 | Redis-Caching | ✅ DONE | `0ac50592` |
| 9-02 | DB-Read-Replicas | TODO | — |
| 9-03 | WebSocket-RealTime | ✅ DONE | `4a6e5181` |
| 9-04 | Per-User-Rate-Limit | TODO | — |
| 9-05 | Lighthouse-Audit | In Progress (Plan erstellt) | — |

## Acceptance Criteria (per Sub-Plan)

### 9-01 Redis-Caching ✅

- `discover:{lat}:{lng}:{radiusKm}` cached TTL 60s
- `search:{hash(query)}` cached TTL 30s
- `group:{id}:stats` cached TTL 5min
- `product:{id}:rating` cached TTL 1min
- Cache-Invalidation bei: neue Order, Review erstellt, Product updated

### 9-03 WebSocket-RealTime ✅

- Socket.io ersetzt 10s-Polling für `/messages`, `/orders`, `/notifications`
- JWT-Auth im Handshake
- Auto-Reconnect (4s backoff, max 5s)

### 9-05 Lighthouse-Audit (In Progress)

Siehe `plans/welle-9/welle-9-05-lighthouse.md` für Detail-Spec.

**Akzeptanz:**
- Performance ≥ 90
- Accessibility ≥ 95
- Best Practices ≥ 90
- SEO ≥ 90
- PWA ≥ 90

## Out-of-Scope (für andere Wellen)

- Real-User-Monitoring (RUM) → Welle 11+
- CDN-Setup für static assets → Welle 11+
- Database-Sharding → Welle 12+ (nur wenn > 10k concurrent Users)
