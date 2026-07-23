# ADR-0005: AI-Optin-Felder in 2.0-Schema

- **Status:** Accepted
- **Datum:** 2026-07-23
- **Kontext:** WIRtschaft 1.0 hat im User-Modell `wantsAIFeatures`, `aiChannel`, `waMsisdn`, `waVerifiedAt`, `tgId`, `tgUsername`, `tgVerifiedAt`, `messagingConsentIP`, `messagingConsentUA`, plus eine `MessagingVerification`-Tabelle. Service-Implementierung (WhatsApp/Telegram-Bot) existiert NICHT.

## Context

AI-Assistant-Features (WhatsApp/Telegram) sind in 1.0 nur als Schema vorbereitet, aber kein Bot-Laufzeit implementiert. In 2.0?

## Decision

**Schema-Felder bleiben, Service-Implementierung entfällt** (genau wie Konzept-PR #19 vorschlägt).

Konkret:
- `users.wantsAIFeatures`, `aiChannel`, `waMsisdn`, `waVerifiedAt`, `waOptOutAt`, `tgId`, `tgUsername`, `tgVerifiedAt`, `tgOptOutAt`, `messagingConsentIP`, `messagingConsentUA`: bleiben
- `messaging_verifications` Tabelle: bleibt
- `MessagingVerification`-Service: existiert, aber Status nur `pending|verified|expired` (kein Versand)
- `/api/onboarding/ai-optin`-Route: existiert, aber nur DB-Update (kein Verify-Versand)
- Kein BullMQ-Worker für AI-Notify (entfällt)

## Consequences

### Positiv
- Migration der 1.0-Daten trivial (gleiche Felder)
- Spätere Bot-Implementierung ohne Schema-Migration möglich
- Respektiert DSGVO-Compliance (Consent-Felder bleiben dokumentiert)
- Kein zusätzlicher Service-Aufwand

### Negativ
- User können Opt-in nicht abschließen (Verify-Token wird generiert aber nicht versendet)
- Verwirrend in UI: "Aktiviert" aber funktioniert nicht

### Mitigations
- UI-Hinweis: "AI-Features coming soon"
- Admin-Tool: Manual-Approve für AI-Opt-in (falls Bot später implementiert wird)
- Wenn Bot nie kommt: Schema-Felder in 3.0 entfernen

## Alternatives Considered

### Schema-Felder komplett entfernen
- 1.0-User verlieren Opt-in-Daten
- Breaking-Change
- **Verworfen**, weil Datenverlust

### Bot-Laufzeit jetzt implementieren
- 2-3 Wochen zusätzlich
- OpenClaw-Integration, Telegram-Bot, WhatsApp-Business-API
- Komplexität: hoch
- **Verworfen**, weil nicht im Scope (siehe Konzept-PR #19: "OpenClaw-Tier entfällt für WIRtschaft")

### Opt-in als Marketing-Feature (nicht Service)
- Schema-Felder, aber UI als "Vote for AI-Features" mit Email-Notification
- **Verworfen**, weil das nicht der ursprüngliche Use-Case war

## Notes

- Lexiclaw hat OpenClaw-Integration (Telegram-Bots als Persona-Agents)
- WIRtschaft hat das nicht
- Konzept-PR #19: "Bewusste Abweichung von Lexiclaw: OpenClaw-/Agent-Tier entfällt"
- Sebi hat 2026-07-23 bestätigt: Schema behalten, Service entfällt

## Status Update

- 2026-07-23: Accepted (Schema behalten, Service entfällt)
