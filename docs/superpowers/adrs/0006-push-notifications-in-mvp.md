# ADR-0006: Push-Notifications in MVP

- **Status:** Accepted
- **Datum:** 2026-07-23
- **Kontext:** WIRtschaft 1.0 hat VAPID-Keys vorbereitet (`NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`), eine `web_push_subscriptions`-Tabelle, und API-Routes `/api/push/subscribe|unsubscribe|send`. Service-Implementierung (web-push-Versand) existiert nur als Skeleton.

## Decision

**Push-Notifications NICHT in MVP von 2.0.** Vorbereitung im Schema, aber kein Service-Worker für Versand.

Konkret:
- `web_push_subscriptions` Tabelle: bleibt (für später)
- `/api/push/subscribe|unsubscribe`: existieren als Stub (DB-Insert nur)
- `/api/push/send`: entfällt
- Kein `web-push` npm-Package
- Kein BullMQ-Worker für Push-Dispatch
- Service-Worker registriert sich nur für PWA-Cache, nicht für Push

## Consequences

### Positiv
- 1-2 Wochen Aufwand gespart (VAPID-Setup, Service-Worker-Push, Background-Handler)
- Kein Apple-Push-Token-Format-Chaos
- Fokus auf Kernfeatures (E-Commerce)
- 1.0 hatte es auch nicht produktiv

### Negativ
- User können keine Push-Benachrichtigungen aktivieren
- Notifications nur via Email (SMTP)

### Mitigations
- Email-Notifications funktionieren (Bucket 03 Notify-Dispatch)
- In-App-Notifications funktionieren (DB + Webapp-Polling)
- Push kann in 3.0 nachgerüstet werden, wenn Use-Case klar ist

## Alternatives Considered

### Push in MVP
- 1-2 Wochen Aufwand
- web-push Library, VAPID-Setup, Service-Worker-Handler
- Apple-Push-Notification-Service für Safari-Push (komplex)
- **Verworfen**, weil nicht im MVP-Scope (User-Feedback: Push wird selten genutzt)

### Email + SMS als Push-Ersatz
- SMS via Twilio: 2-3 Tage
- Email: bereits implementiert
- **Verworfen**, weil SMS zusätzliche Kosten verursacht

### In-App-Notifications als Push-Ersatz
- Bell-Icon im Header, Polling alle 30s
- ~2 Tage Aufwand
- **Bereits in 2.0 enthalten** (siehe Welle 2: `notifications` Modul)

## Notes

- Lexiclaw hat Push via `kg-push-notifier` Worker (nicht in WIRtschaft-Scope)
- WIRtschaft 1.0 hatte es nur vorbereitet
- Sebi hat 2026-07-23 entschieden: "Vorbereitung reicht, Service später"

## Status Update

- 2026-07-23: Accepted (Vorbereitung, kein MVP-Service)
