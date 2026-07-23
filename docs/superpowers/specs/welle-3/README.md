# Welle 3 Spec: Realtime + Worker

> **Status:** Draft
> **Dauer:** 1 Woche
> **Ziel:** Socket.io-basierte Realtime-Updates + 5 BullMQ-Worker für Background-Jobs.

## Voraussetzungen

- Welle 2 komplett (Domain-Module + Routes)
- Welle 1 BullMQ-Setup (queues.ts, registerWorker)
- Redis läuft (Railway + docker-compose)

## Scope

| # | Komponente | Plan | Aufwand |
|---|---|---|---|
| 1 | Socket.io-Server auf demselben HTTP-Server | `welle-3-01-socket.md` | 1 Tag |
| 2 | Redis-PubSub-Bridge (Multi-Server-Ready) | (in Plan 01) | 0.5 Tage |
| 3 | Worker `wirtschaft-notify-dispatch` (Email + In-App) | `welle-3-02-workers.md` | 1 Tag |
| 4 | Worker `wirtschaft-stock-aggregator` (cron 5min) | (in Plan 02) | 0.5 Tage |
| 5 | Worker `wirtschaft-slot-expiry` (cron 15min) | (in Plan 02) | 0.5 Tage |
| 6 | Worker `wirtschaft-payout-processor` (cron stündlich) | (in Plan 02) | 1 Tag |
| 7 | Worker `wirtschaft-cleanup` (cron täglich) | (in Plan 02) | 0.5 Tage |
| 8 | Realtime-Events (`order:status-changed`, etc.) | `welle-3-03-events.md` | 1 Tag |

**Total: 5-6 Tage**

## Architektur

```
Browser (Webapp)
  │  Socket.io (WSS)
  ▼
┌─────────────────────────────────────────────────────────────┐
│ Express-Server :3001                                        │
│  ┌──────────────────────┐  ┌──────────────────────┐          │
│  │ Socket.io            │  │ BullMQ-Workers        │          │
│  │ (WSS, JWT-Handshake) │  │ (same process)        │          │
│  └──────────┬───────────┘  └──────────┬───────────┘          │
│             │                          │                     │
│             └────── Redis ─────────────┘                     │
│             (Pub/Sub: wirtschaft:events)                     │
│                                                              │
│  ┌──────────────────────────────────────────┐              │
│  │ Service-Layer (Welle 2)                  │              │
│  │  → publish('wirtschaft:events', event)  │              │
│  └──────────────────────────────────────────┘              │
└─────────────────────────────────────────────────────────────┘
```

## Realtime-Events (Welle 3)

| Event | Publisher (Service) | Subscriber (Webapp) | Trigger |
|---|---|---|---|
| `order:status-changed` | `orderService.updateStatus` | Consumer (eigene Orders) | Order-State-Transition |
| `order:new` | `orderService.createMultiProducer` | Producer (eigene Produkte) | Neue Bestellung |
| `stock:changed` | `stockService.book` | Producer (eigene Offers) | Stock-Buchung |
| `slot:capacity-changed` | `slotService.incrementBookings` | Consumer-Map | Slot voll |
| `pickup:hours-changed` | `locationService.update` | Consumer-Map | Öffnungszeiten geändert |
| `producer:verified` | `adminService.verifyProducer` | Producer-Dashboard | Verifikation granted |
| `user:auth-expired` | Auth-Middleware | Webapp (Logout) | Token-Expired |

## Worker (Welle 3)

| Worker | Trigger | Purpose |
|---|---|---|
| `wirtschaft-notify-dispatch` | on-demand (BullMQ-Job) | Sendet Email + In-App-Notification |
| `wirtschaft-stock-aggregator` | cron alle 5min | Rekonstruiert Offer-Stock aus Ledger |
| `wirtschaft-slot-expiry` | cron alle 15min | Deaktiviert abgelaufene Pickup-Slots |
| `wirtschaft-payout-processor` | cron stündlich | Verarbeitet pending Payouts |
| `wirtschaft-cleanup` | cron täglich | Alte Sessions, abgelaufene Tokens |

## Tech Stack

| Tool | Version | Zweck |
|---|---|---|
| socket.io | ^4.7 | WebSocket-Server |
| @socket.io/redis-adapter | ^8 | Multi-Server-Broadcast |
| ioredis | ^5.4 | (schon in Welle 1) |
| bullmq | ^5.26 | (schon in Welle 1) |

## Definition of Done

- [ ] Socket.io-Server läuft auf demselben HTTP-Server
- [ ] JWT-Handshake verifiziert Token
- [ ] Redis-PubSub-Bridge funktioniert
- [ ] 5 Worker registriert + getestet
- [ ] 7 Events publiziert + konsumiert
- [ ] Webapp kann verbinden (Welle 4-5 baut darauf)
- [ ] Graceful-Shutdown schließt alle Worker + Sockets
- [ ] All Quality-Gates PASSED
