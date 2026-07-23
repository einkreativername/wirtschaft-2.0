# ADR-0010: Daten-Migration (Vollständig vs. Nur Profile vs. Greenfield)

- **Status:** Accepted
- **Datum:** 2026-07-23
- **Kontext:** WIRtschaft 1.0 hat Production-Daten: ~17 Producer, ~26 Locations, 1000+ Offers, ~1000+ User, Orders, Beta-Signups. Sollen die Daten in 2.0 migriert werden? Wenn ja, welche?

## Decision

**Vollständige Migration mit Stufung.**

Phase A (parallel, ab Welle 1):
- `users` (alle Rollen)
- `producer_profiles`, `consumer_profiles`, `municipal_profiles` (mit allen Feldern)
- `documents` (Producer-Verifikations-Dokumente, Storage-URLs)

Phase B (ab Welle 5, vor Webapp-Launch):
- `products`, `product_images`, `offers`, `stock_ledger`
- `pickup_locations`, `pickup_slots`, `pickup_location_stock`
- `location_memberships`
- `documents` (Storage-URLs portieren zu 2.0-Bucket oder gleicher Bucket behalten)

Phase C (nach MVP-Launch, Welle 7):
- `orders`, `order_items`, `payouts`
- `beta_signups`
- `messaging_verifications`
- `producer_operations_settings`
- `score_events` (falls 1.0 schon welche hat)

**NICHT migriert:**
- `accounts`, `sessions`, `verification_tokens` (NextAuth-Token, wegwerfbar)
- `media` (lose, generische Media-Tabelle — wird in 2.0 normalisiert)
- `orders.payment_*` (Stripe-Daten, bleiben in Stripe, nur Refs migrieren)

## Consequences

### Positiv
- Bestehende Producer-Profile + Offers gehen nicht verloren
- User können sich nach Cutover sofort einloggen (bcrypt-Kompatibilität)
- Storage-Buckets bleiben (Supabase-URLs portieren trivial)
- Order-History bleibt für Producer sichtbar

### Negativ
- 2 Migrations-Scripts nötig (Phase A + Phase B/C)
- ID-Translation-Tabelle (1.0 String-CUIDs ↔ 2.0 bigserial-IDs)
- Daten-Validierung nach Migration (Stichproben, COUNT-Vergleich)
- Rollback-Plan komplexer

### Mitigations
- Phase A: Read-Only-1.0, Schreib-Operationen in 2.0
- Phase B: Sync-Worker (cron alle 5min) kopiert neue Daten
- Phase C: Bulk-INSERT mit Validation, dann Read-Only-Switch
- 1.0-Tabellen bleiben 4 Wochen als Read-Only-Backup

## Alternatives Considered

### Nur User + Producer-Profile migrieren, Rest Greenfield
- 1-2 Wochen Aufwand gespart
- Aber: Producer müssten Offers/Produkte manuell neu anlegen
- Order-History weg
- **Verworfen**, weil User-Bestand kritisch ist

### Greenfield ohne Daten-Migration
- 0 Migrations-Aufwand
- Aber: alle User verlieren Account, Producer verlieren Profile, Order-History weg
- **Verworfen**, weil Production-Daten Wert haben

### Vollständige Migration inkl. Storage + Stripe-Customer
- Alles migrieren, nichts geht verloren
- Aufwand: +1-2 Wochen (Stripe-Connect-Account-Migration)
- **Verworfen**, weil Stripe-Customer-IDs in Stripe bleiben, nur Refs migrieren

## Notes

- Lexiclaw wurde auch mit Datenmigration gebaut (von früheren Versionen)
- DigitalDorf ist greenfield (kein 1.0-Stand)
- bcrypt-Hashes sind kompatibel (1.0 nutzt bcryptjs, 2.0 nutzt bcryptjs — gleiche Library, gleicher Hash-Algorithmus)
- Supabase-Storage-Buckets: gleiche URL-Pattern, kein URL-Rewrite nötig
- Sebi hat 2026-07-23 entschieden: "Vollständig migrieren, gestuft"

## Status Update

- 2026-07-23: Accepted (Vollständig, gestuft)
