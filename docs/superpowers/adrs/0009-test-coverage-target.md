# ADR-0009: Test-Coverage-Ziel

- **Status:** Accepted
- **Datum:** 2026-07-23
- **Kontext:** WIRtschaft 1.0 hat Coverage-Schwellen in `jest.config.js` (75% global, 90% cart, 95% distance, 85% payment), die mit nur 2 Unit-Tests unmöglich erreicht werden. Realistischer Test-Coverage-Ziel für 2.0?

## Decision

**Coverage-Ziel gestaffelt nach Domain-Kritikalität:**

| Domain | Ziel | Begründung |
|---|---|---|
| **Auth** (Bucket 01) | 90% | Security-kritisch, IDOR-Prevention, JWT-Verifikation |
| **Order** (State-Machine) | 90% | Finanz-kritisch, Status-Transitions, Stripe-Integration |
| **Payment** (Stripe-Webhook) | 90% | Finanz-kritisch, Idempotenz |
| **Distance-Calculation** (geo) | 95% | Hard business rule, muss korrekt sein |
| **Stock-Ledger** (catalog) | 85% | Append-only, Concurrency-kritisch |
| **Producer-Matching** (scoring) | 80% | Algorithmus-kritisch, aber weniger Security |
| **Cart** (webapp) | 85% | State-Management, Multi-Producer-Logik |
| **Map** (webapp) | 70% | UI-Komponenten, schwerer zu testen |
| **Marketing** (beta-signup) | 70% | Validation, Rate-Limit |
| **Notifications** (email) | 75% | SMTP-Integration, externe Dependency |
| **Admin** | 60% | Meist Read-Operations |
| **Global** (gesamtes Repo) | **70%** | Durchschnitt, hoch-kritische Bereiche höher |

## Consequences

### Positiv
- Realistisch erreichbar (1.0 hatte ~10%, 2.0 strebt 70% an)
- Sicherheits-kritische Bereiche (Auth, Payment) haben höchste Schwellen
- Test-Coverage als CI-Gate (PR wird blockiert wenn <Ziel)

### Negativ
- Mehr Test-Aufwand in Welle 1-2 (TDD diszipliniert)
- Manche Bereiche (UI-Komponenten) sind schwerer zu testen

### Mitigations
- Quality-Gate-Script: `scripts/quality/coverage-gate.sh` mit Domain-spezifischen Schwellen
- Vitest-Setup mit Coverage-Reports
- E2E-Tests (Playwright) als Backup für schwer testbare UI

## Alternatives Considered

### 90% global
- 1.5x mehr Test-Aufwand
- Overkill für Marketing/Admin-Bereiche
- **Verworfen**, weil nicht alle Bereiche gleich kritisch sind

### 50% global (minimal)
- Schneller zu erreichen
- Sicherheits-kritische Bereiche untertestet
- **Verworfen**, weil Auth/Payment/Order mindestens 90% brauchen

### Kein Coverage-Ziel
- Freiwillige Tests
- Realität: nur 10% wie 1.0
- **Verworfen**, weil dann keine Garantie für Qualität

## Notes

- Lexiclaw hat vitest-Setup mit Coverage-Threshold 70%
- DigitalDorf hat kein explizites Coverage-Ziel
- WIRtschaft 1.0 hatte Schwellen definiert, aber mit 2 Tests nicht erreichbar
- Sebi hat 2026-07-23 entschieden: "70% global, 90% für Auth/Payment, gestaffelt nach Kritikalität"

## Status Update

- 2026-07-23: Accepted (gestaffelt nach Domain)
