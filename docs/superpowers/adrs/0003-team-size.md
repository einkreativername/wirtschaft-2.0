# ADR-0003: Team-Größe und Timeline

- **Status:** Accepted
- **Datum:** 2026-07-23
- **Kontext:** WIRtschaft 2.0 hat 8 Wellen mit unterschiedlichem Aufwand. Solo-Dev, 2- oder 3-Dev-Team hat verschiedene Timeline und Risiken.

## Context

Wie viele Entwickler für WIRtschaft 2.0, und welcher Timeline?

## Decision

**Solo-Dev (Sebi)** mit Option auf **2-Dev-Team** falls Wellen 1-3 (Server) und 4-6 (Webapp) parallel laufen sollen.

**Realistische Timeline (Solo):** 12 Wochen
**Realistische Timeline (2 Devs):** 6-8 Wochen
**Realistische Timeline (3 Devs):** 4-5 Wochen (mit dediziertem DevOps/Migration)

## Consequences

### Solo-Pfad
- Sequenzielle Wellen (1-2-3-4-5-6-7-8)
- Lernkurve vollständig (Drizzle, BullMQ, Socket.io, vite-plugin-pwa)
- Kein Merge-Overhead
- Kontext-Switches zwischen Server/Webapp

### 2-Dev-Pfad (empfohlen)
- Dev 1: Server (Wellen 1-3)
- Dev 2: Webapp (Wellen 4-6)
- Beide: Welle 7-8 (Datenmigration + Cutover)
- Wöchentliche Syncs für Interface-Definitionen (Zod-Contracts in `wirtschaft-shared`)

### 3-Dev-Pfad
- Dev 1: Server
- Dev 2: Webapp
- Dev 3: DevOps/Datenmigration
- Cutover in 4-5 Wochen

## Empfehlung

**2 Devs, 6-8 Wochen** als optimales Verhältnis. Solo nur, wenn kein 2. Dev verfügbar.

## Alternatives Considered

### 4+ Devs
- Noch schneller (3-4 Wochen)
- Aber: Communication-Overhead, Merge-Konflikte
- Solo-Initiative, vermutlich Overkill
- **Verworfen**

### Outsource an externes Team
- Schnell, aber Knowledge-Transfer-Aufwand
- Code-Qualität-Risiko
- **Verworfen**, weil Sebi das Lexiclaw-Pattern kennt und selbst iterieren will

## Notes

- Lexiclaw wurde auch von Sebi allein (mit AI-Support) gebaut
- Spec-Pack macht Solo-Execution realistisch (Specs sind das Onboarding)
- Falls Welle 4-6 (Webapp) zu groß wird: Outsource Webapp-Pages an Freelancer

## Status Update

- 2026-07-23: Accepted (Solo-Pfad mit 2-Dev-Option)
