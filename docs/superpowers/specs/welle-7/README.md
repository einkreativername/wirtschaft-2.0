# Welle 7 Spec: Datenmigration (1.0 → 2.0)

> **Status:** Draft | **Dauer:** 1 Woche
> **Ziel:** Alle WIRtschaft-1.0-Daten (User, Producer, Offers, Orders) sind in 2.0 migriert. 1.0 wird Read-Only.

## Strategie (siehe ADR-0010)

**Phase A (ab Welle 1, parallel):** User + Auth (kontinuierlich, sobald 2.0-Auth läuft)
**Phase B (ab Welle 5, vor Webapp-Launch):** Domain-Daten (Producer, Products, Offers, Pickup, Memberships)
**Phase C (Welle 7, vor Cutover):** Orders, Analytics, Marketing
**Phase D (Welle 8):** Cutover, 1.0 → Read-Only

## Scope

| # | Plan | Aufwand |
|---|---|---|
| 1 | Schema-Migration Phase A: Users + Auth | 1 Tag |
| 2 | Schema-Migration Phase B: Producer + Catalog + Pickup | 2 Tage |
| 3 | Schema-Migration Phase C: Orders + Marketing + Analytics | 1 Tag |
| 4 | Sync-Worker (cron alle 5min) für kontinuierliche Sync | 1 Tag |
| 5 | Validation + Stichproben + Cutover-Readiness-Check | 1 Tag |

**Total: 6 Tage**

## Architektur

```
scripts/migration/
├── phase-a-users.ts           # User-Migration (Welle 1-7 kontinuierlich)
├── phase-b-catalog.ts         # Producer/Products/Offers/Pickup (Welle 5-7)
├── phase-c-orders.ts          # Orders/Analytics/Marketing (Welle 7)
├── sync-worker.ts              # Cron-Worker (Welle 5-8, kontinuierlich)
└── validation.ts              # Stichproben + COUNT-Vergleich

src/scripts/
└── id-translation.ts          # Helper: old-ID → new-ID Lookup
```

## Tools

- **psql** für SQL-Scripts
- **tsx** für TypeScript-Scripts
- **CSV-Export** aus 1.0 (Supabase-Studio oder pg_dump)
- **Bulk-INSERT** mit Drizzle-Transactions

## Definition of Done

- [ ] Alle Phase-A/B/C-Scripts geschrieben + getestet
- [ ] ID-Translation-Table vollständig
- [ ] Sync-Worker läuft (Welle 5-8 kontinuierlich)
- [ ] Validation: Stichproben-Tests grün (User-Count, Product-Count, Order-Count stimmen)
- [ ] 1.0-Schema auf Read-Only gesetzt
- [ ] Cutover-Readiness-Check PASSED
- [ ] All Quality-Gates PASSED
