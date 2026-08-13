# Welle 12 Plan 00: Overview — Pre-Welle 12 Hardening

> **Erstellt:** 2026-08-13
> **Status:** 8/11 Sub-Plans done, 3 offen (W12-1, W12-10, W12-11)
> **Geschätzt verbleibend:** ~1,5–2 Tage

## Ziel

Die aus dem UI/API-Audit (siehe `docs/superpowers/issues/ui-audit-welle-12-pre.md`) identifizierten Bugs fixen, plus die zwei großen offenen Sub-Plans (Auth-Hardening, Role-Switcher) umsetzen.

## Sub-Plans

| # | Plan | Status | Commit |
|---|---|---|---|
| **W12-1** | Frontend-Auth-Hardening (proaktiver Refresh + 401-Loop-Schutz) | ✅ done | d73c2665 |
| W12-2 | Login/Refresh onboarded (B-2) + Step-2 Conditional (B-3) | ✅ done | c25b1ae, 0789204 |
| W12-3 | Frontend-Routing (B-4 /profile → /me) | ✅ done | 0789204 |
| W12-4 | Producer-Edge-Node-AuthZ (B-5) | ✅ done | c25b1ae |
| W12-5 | Dev-Setup-Doku (B-6) | ✅ done | 0144dbc |
| W12-6 | Dorflife-Settings (B-7) | ✅ done | 0789204 |
| W12-7 | Onboarding A11y (B-8) | ✅ done | 0144dbc |
| W12-8 | Dev-Rate-Limit (B-9) | ✅ done | 0144dbc |
| W12-9 | Landing-Cleanup (B-10) | ⏭️ skip (nicht reproduziert) | — |
| **W12-10** | Role-Switcher in AppShell (B-11) | ✅ done | 35fb93dc |
| **W12-11** | Audit-Pass 3 (browser-basiert) | ⏳ offen (braucht Sebi) | — |
| W12-12 | seed-test-roles isActive (B-12) | ✅ done | 10e7649 |
| W12-13 | Test-User hard-delete (B-13) | ✅ done | 10e7649 |
| W12-16 | /admin/pickup-locations Pfad-Inkonsistenz (B-16) | ✅ done | 10e7649 |

## Tech-Stack

- **Backend:** Express + Drizzle + Zod (unverändert)
- **Frontend:** React 19 + TanStack Query + react-helmet-async (unverändert)
- **Auth:** JWT (Access 15min, Refresh-Cookie 30 Tage, HttpOnly + Path=/auth)

## Implementation-Reihenfolge — abgeschlossen

1. ✅ **W12-2 bis W12-8 (Batch 1)** — Frontend-Bugs + Dev-Quality-Fixes
2. ✅ **W12-12/13/16 (Batch 2)** — Test-User-Setup, hard-delete, /admin/pickup-locations
3. ✅ **W12-1 (Batch 3)** — Frontend-Auth-Hardening (proaktiver Refresh, 401-Coalescing, Toast)
4. ✅ **W12-10 (Batch 4)** — Multi-Role-Switcher in AppShell
5. ⏳ **W12-11** — Browser-basierter Audit-Pass 3 (Sebi muss Browser-Test machen)

## Acceptance (für Welle 12 gesamt)

- [x] Alle 9 identifizierten Frontend-Bugs (B-2 bis B-11) gefixt ✅
- [x] Alle 3 identifizierten Backend-Bugs (B-12, B-13, B-16) gefixt ✅
- [x] W12-1: Frontend-Auth-Flow überlebt Token-Expiry (Proactive Refresh alle 14min, 401-Coalescing)
- [x] W12-10: Multi-Role-User können aktive Rolle im UI wechseln (RoleSwitcher in AppShell)
- [ ] W12-11: Browser-Audit aller 4 Rollen ohne Bugs — braucht Sebi (Browser-Auth-Guard blockt)
