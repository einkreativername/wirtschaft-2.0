# ADR-0001: Greenfield-Rebuild vs. Strangler-Pattern-Migration

- **Status:** Accepted
- **Datum:** 2026-07-23
- **Entscheider:** Sebi (einkreativername)
- **Kontext:** WIRtschaft 1.0 ist ein 644-Datei-Next.js-Monolith mit 81 API-Routes, 25 Prisma-Modellen und 5 parallelen Map-Generationen. Konzept-PR #19 schlägt Strangler-Migration vor, die das System in 4 Wellen auf Express-Gateway umzieht.

## Context

WIRtschaft 1.0 läuft produktiv, ist aber strukturell an einer Sollbruchstelle. Zwei Migrations-Pfade sind möglich:

1. **Strangler-Pattern** (Konzept-PR #19): Next.js-Monolith bleibt, daneben entsteht Express-Gateway, Domäne für Domäne wird umgezogen (4 Wellen, 6-9 Wochen).
2. **Greenfield-Rebuild**: Komplette Neuentwicklung mit Drizzle/Express/Vite auf Basis des Lexiclaw-Transfer-Kits. 1.0 läuft weiter bis Cutover, dann abgeschaltet (8-12 Wochen).

## Decision

**Greenfield-Rebuild** auf Basis des Lexiclaw-Transfer-Kits + DigitalDorf-Patterns.

## Consequences

### Positiv
- Multi-Repo erlaubt unabhängige Deploys (Server→Railway, Webapp→Vercel)
- Test-First-Approach von Anfang an (kein 1.0-Legacy-Code)
- Bundle-Size von Anfang an klein (~150 'use client' statt 326)
- 1 Codebasis langfristig (1.0 wird nach 4 Wochen Read-Only-Backup gelöscht)
- Datenmigration ist einmalig (SQL-Job + ID-Translation-Tabelle)

### Negativ
- Aufwand: 8-12 Wochen Solo-Dev (vs. 6-9 Wochen Strangler)
- Datenmigration ist fehleranfällig (bcrypt-Hashes OK, aber ID-Kollisionen möglich)
- Cutover-Downtime (vs. inkrementell beim Strangler)
- 2 Codebasen während 1-2 Wochen Parallel-Run

### Risiken
- 1.0 läuft während Greenfield-Entwicklung → keine "Quick-Fix"-Pressure, weil separate Codebasis
- Schema-Collision (1.0 in `public`, 2.0 in `wirtschaft2`-Schema) → separate Schemas, getestet
- Drizzle-Lernkurve → Lexiclaw-Snippets + DigitalDorf-Live-Referenz

## Alternatives Considered

### Strangler-Pattern (PR #19)
- 2 Codebasen aktiv während 6+ Wochen
- Jede Welle muss 1.0-Code anfassen → Refactoring-Overhead
- Bundle bleibt während Wellen 1-3 schlecht (1.0-Code aktiv)
- 6-9 Wochen Aufwand geschätzt (realistisch eher 10+ Wochen mit Refactoring)
- **Verworfen**, weil Greenfield langfristig weniger Komplexität hat

### Inkrementelles Refactoring (1.0 behalten, nur Pain-Points fixen)
- Auth-Split-Brain fixen, Service-Boundary ziehen, Map konsolidieren
- Aufwand: 3-4 Wochen, aber beseitigt nicht die strukturellen Probleme (Next.js-Monolith bleibt)
- **Verworfen**, weil nur Symptome bekämpft, nicht Ursachen

## Notes

- Lexiclaw-Transfer-Kit (14 Buckets, snippets-bereit) macht Greenfield zur realistischen Option
- DigitalDorf (`digitaldorf-server/src/modules/wirtschaft/wirtschaftService.js`) ist Live-Referenz
- Sebi hat 2026-07-23 die Entscheidung getroffen

## Status Update

- 2026-07-23: Accepted (Greenfield mit Lexiclaw-Transfer-Kit)
