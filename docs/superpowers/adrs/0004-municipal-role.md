# ADR-0004: Municipal-Rolle in 2.0

- **Status:** ~~Accepted (Stub)~~ → **Superseded by Rev1: Accepted (Voll)**
- **Datum:** 2026-07-23 (Rev1: 2026-07-23)
- **Kontext:** WIRtschaft 1.0 hat eine `MUNICIPAL`-Rolle mit echtem Frontend-Support. Die ursprüngliche ADR-0004-Entscheidung (Stub) basierte auf der Annahme, dass 1.0 nur ein Schema-Stub ist. **Nach Review von dev.digital-dorf.de (1.0-Production) zeigt sich: Municipal hat volles UI-Segment** (TargetGroupsSplit mit "Für Kommunen"-Card, eigene Verifikations-Pages, eigene Mission-Seite).

## Context (Rev1)

**Diskrepanz gefunden:** 1.0-Frontend (dev.digital-dorf.de) hat:
- `EnhancedHomepageHero` mit Trust-Indicators
- `TargetGroupsSplit` mit 3 Cards: **Konsumenten / Produzenten / Kommunen** (jeweils mit Bild-Header + "Mehr erfahren"-CTA)
- `/municipal`-Route (Registrierung)
- `/mission` als Civic-Engagement-Page
- Footer-Link "Für Kommunen"
- `/register/municipal` als Onboarding-Pfad

**Wenn 2.0 Municipal als Stub behandelt → 1.0-Landing verliert 1/3 der Marketing-Story, Conversion-Drop erwartbar.**

## Decision (Rev1)

**MUNICIPAL als 3. vollwertige Rolle in 2.0** mit echtem Dashboard + minimalem Feature-Set.

Konkret:
- `users.role` Enum: `CONSUMER | PRODUCER | MUNICIPAL | ADMIN` (bleibt)
- `municipal_profiles` Tabelle: bleibt
- `MunicipalProfile`-Service: vollständig (CRUD, IDOR-safe)
- `/municipal/*`-Routes: vollständig (Dashboard + 3-4 Pages)
- **Municipal-Dashboard:** mit 3 Kern-Features:
  1. **Region-Stats** — Anzahl lokaler Produzenten, Bestell-Volumen, CO₂-Einsparung
  2. **Verifikations-Queue** — Producer-Verifikations-Requests (eigene Region)
  3. **Civic-Reports** — Quartals-Reports für die Region
- **Marketing-Landing:** behält "Für Kommunen"-Card (analog 1.0)

## Scope-Erweiterung (vs. ADR-0004-Rev0)

| Was | Rev0 (Stub) | Rev1 (Voll) |
|---|---|---|
| Schema | bleibt | bleibt |
| Service | read-only | full CRUD + Stats |
| Routes | 1 (redirect) | 4 (Dashboard, Region-Stats, Verify-Queue, Reports) |
| Frontend-Pages | 0 | 4 |
| Marketing-Card | ❌ | ✓ (wie 1.0) |
| Aufwand | 0h | +1 Woche |

## Consequences

### Positiv
- Marketing-Story bleibt konsistent (3 Segmente)
- 1.0-User-Conversion-Pfad bleibt erhalten
- Municipal-User (offizielle Stellen, Landkreise) können WIRtschaft strategisch nutzen
- Differenzierung von reinen Consumer-Märkten (Trust-Signal)

### Negativ
- +1 Woche Aufwand (jetzt 9-13 Wochen statt 8-12)
- Municipal-Features sind initial read-only-light (Reports aus Aggregates, keine Admin-Powers)
- Scope-Creep-Risiko: Civic-Reports könnten später zu "Public-Sector-Module" auswachsen

### Mitigations
- **Municipal-Scope klar begrenzen:** Region-Stats + Verify-Queue + Reports. KEINE Subventions-Verwaltung, KEINE Vertrags-Management, KEINE Public-Procurement
- 1.0-1.0-User-Onboarding bleibt 1:1 (registrieren, Profil, Dashboard)
- Admin-Rolle hat weiterhin Platform-weite Powers (Municipal nur region-scoped)

## Alternatives Considered

### Municipal komplett entfernen
- 1.0-Municipal-User müssen migriert werden (Rolle → CONSUMER oder löschen)
- Breaking-Change für 1.0-Marketing-Story
- **Verworfen**, weil 1.0 Municipal prominent bewirbt

### Municipal als Producer-Subtype
- Municipal-User kann Standorte registrieren, die "öffentlich" sind
- Producer-Features ohne eigene Produkte
- **Verworfen**, weil Civic-Engagement ≠ Commercial-Activity

### Municipal als Producer-Subtype mit Region-Stats
- Hybrid: Producer-Features + zusätzliche Region-Stats
- Komplexe Permission-Modell
- **Verworfen**, weil Municipal-Use-Cases nicht Commercial sind

## Notes
- **WICHTIG:** Diese Revision ist Ergebnis der Evaluation von dev.digital-dorf.de am 2026-07-23
- 1.0-Frontend zeigt klares Civic-Engagement-Engagement (Mission, Trust-Indicators)
- Lexiclaw hat keine Municipal-Rolle (Domain-spezifisch)
- Sebi hat 2026-07-23 entschieden: "Municipal voll ausbauen, nicht stub"

## Status Update
- 2026-07-23: ~~Accepted (Stub)~~
- 2026-07-23 (Rev1): Accepted (Voll) — Municipal bekommt Dashboard, Stats, Verify-Queue, Reports
