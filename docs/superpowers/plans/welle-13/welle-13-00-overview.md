# Welle 13 Plan 00: Overview — Demo-Readiness

> **Erstellt:** 2026-08-25
> **Status:** 0/6 Sub-Plans done
> **Spec:** `docs/superpowers/specs/welle-13.md`
> **Geschätzt:** 2.5–3.5 Tage

## Ziel

Polish-Schicht für den externen Demo-Use-Case. Plattform fühlt sich production-ready an — keine blanken Screens, keine "Failed to fetch" Toasts, kein 2s weißer Bildschirm, kein leerer Bereich ohne Empty-State.

## Sub-Plans

| # | Plan | Aufwand | Status | Commit |
|---|------|---------|--------|--------|
| W13-1 | Error-Pages (404, 500, Network) | 0.5d | ⏳ | — |
| W13-2 | Loading-Skeletons | 0.5d | ⏳ | — |
| W13-3 | Empty-States | 0.5d | ⏳ | — |
| W13-4 | Onboarding-Polish + Demo-Mode | 1d | ⏳ | — |
| W13-5 | Performance-Pass | 1d | ⏳ | — |
| W13-6 | Browser-Audit Nachzug | 0.5d | ⏳ | — |

## Implementation-Reihenfolge

1. **W13-1** (Tag 1, Vormittag) — Error-Handling-Grundlage
2. **W13-2** (Tag 1, Nachmittag) — Loading-UI-Grundlage
3. **W13-3** (Tag 2, Vormittag) — Empty-UI-Grundlage
4. **W13-4** (Tag 2 Nachmittag + Tag 3 Vormittag) — Onboarding + Demo-Mode (kritischster Sub-Plan)
5. **W13-5** (optional, Tag 3 Nachmittag) — Performance
6. **W13-6** (nach Sebi-Side) — Audit-Fixes

## Architektur (siehe Spec AD-13.1 bis AD-13.3)

- **AD-13.1**: `<Skeleton>` und `<EmptyState>` als UI-Primitives
- **AD-13.2**: Demo-Mode via `VITE_DEMO_MODE` + `DEMO_MODE=1` ENV
- **AD-13.3**: React.lazy() für Map/Charts-Chunks

## Tech-Stack

- Frontend: React 19 + TanStack Query + react-helmet-async (unverändert)
- Server: Express + Drizzle (unverändert)
- Tests: Vitest + Testing Library + Playwright (E2E optional)

## Acceptance (Welle 13 gesamt)

- [ ] W13-1: 404, 500, Network-Failure haben dedizierte Pages/Toasts
- [ ] W13-2: 6 Haupt-Views (Discover, Product, Orders, Cart, Messages, Profile) zeigen Skeletons
- [ ] W13-3: 6 Haupt-Views zeigen Empty-States bei leeren Daten
- [ ] W13-4: Demo-Mode funktioniert (1-Click-Login), Onboarding ist polished
- [ ] W13-5: Lighthouse ≥ 90 auf Landing (optional)
- [ ] W13-6: Alle Browser-Audit-Bugs gefixt
- [ ] Typecheck, Lint, alle Tests grün
- [ ] Demo-Showcase-URL funktioniert End-to-End (Vercel + Railway)
