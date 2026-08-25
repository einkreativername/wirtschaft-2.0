# Welle 12 Plan 00: Overview — Pre-Welle 12 Hardening

> **Erstellt:** 2026-08-13
> **Letztes Update:** 2026-08-25
> **Status:** 11/12 Sub-Plans done, 1 offen (W12-11 — Sebi-Blocker)
> **Geschätzt verbleibend:** ~30 Min Sebi-Side + Welle-13-Plan

## Ziel

Die aus dem UI/API-Audit (siehe `docs/superpowers/issues/ui-audit-welle-12-pre.md`) identifizierten Bugs fixen, plus die großen offenen Sub-Plans (Auth-Hardening, Role-Switcher, Header-Makeover) umsetzen.

## Sub-Plans

| # | Plan | Status | Commit / Anmerkung |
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
| **W12-11** | Audit-Pass 3 (browser-basiert) | ⏳ offen | braucht Sebi (siehe unten) |
| W12-12 | seed-test-roles isActive (B-12) | ✅ done | 10e7649 |
| W12-13 | Test-User hard-delete (B-13) | ✅ done | 10e7649 |
| **W12-14** | Header-Makeover (Counter + Dropdowns + Mobile) | ✅ done | Implementation im Working-Tree, wird committed — siehe W12-14-Plan |
| W12-16 | /admin/pickup-locations Pfad-Inkonsistenz (B-16) | ✅ done | 10e7649 |

## Tech-Stack

- **Backend:** Express + Drizzle + Zod (unverändert)
- **Frontend:** React 19 + TanStack Query + react-helmet-async (unverändert)
- **Auth:** JWT (Access 15min, Refresh-Cookie 30 Tage, HttpOnly + Path=/auth)

## Implementation-Reihenfolge — abgeschlossen

1. ✅ **W12-2 bis W12-8 (Batch 1)** — Frontend-Bugs + Dev-Quality-Fixes
2. ✅ **W12-12/13/16 (Batch 2)** — Test-User-Setup, hard-delete, /admin/pickup-locations
3. ✅ **W12-1 (Batch 3)** — Frontend-Auth-Flow überlebt Token-Expiry (Proactive Refresh alle 14min, 401-Coalescing)
4. ✅ **W12-10 (Batch 4)** — Multi-Role-User können aktive Rolle im UI wechseln
5. ✅ **W12-14 (Batch 5)** — Header-Makeover: Counter-Icons + Dropdowns + Mobile-Nav
6. ⏳ **W12-11 (Batch 6)** — Browser-Audit-Pass 3 (Sebi-Blocker, siehe unten)

## Acceptance (für Welle 12 gesamt)

- [x] Alle 9 identifizierten Frontend-Bugs (B-2 bis B-11) gefixt
- [x] Alle 3 identifizierten Backend-Bugs (B-12, B-13, B-16) gefixt
- [x] W12-1: Frontend-Auth-Flow überlebt Token-Expiry
- [x] W12-10: Multi-Role-User können aktive Rolle im UI wechseln
- [x] W12-14: Header macht alle wesentlichen Routen direkt erreichbar
- [ ] W12-11: Browser-Audit aller 4 Rollen ohne Bugs — braucht Sebi

## W12-11 (Sebi-Action)

**Vorbedingungen** (erst erfüllen, dann audit):
- W12-14 committed + re-deployed (Track A)
- Railway-Server live + `VITE_API_BASE` aktualisiert (siehe `docs/operations/deploy-demo.md`)

**Manuelle Checks** (jeweils als audit-{consumer,producer,admin,muni}@wirtschaft.local, Passwort `Test1234!`):

| # | Rolle | Was prüfen | Erwartung |
|---|---|---|---|
| 1 | CONSUMER | Discover-Page lädt | Karte zeigt Pins, Liste zeigt Produkte |
| 2 | CONSUMER | Product-Detail-Page | Reviews, Favorites-Button, Add-to-Cart funktioniert |
| 3 | CONSUMER | Cart → Checkout | Stripe-Element lädt (oder graceful 500 mit Error-Toast) |
| 4 | CONSUMER | Orders | Liste + Detail rendern |
| 5 | CONSUMER | Messages | Thread-Liste, Read/Unread-Counter |
| 6 | PRODUCER | Group-Dashboard | Stats (Revenue, Top-Products) zeigen |
| 7 | PRODUCER | Group-Products-Management | CRUD funktioniert |
| 8 | PRODUCER | Kanban | Drag-and-Drop Status-Change funktioniert |
| 9 | ADMIN | Edge-Node-Dashboard | Uptime-Graph rendert |
| 10 | ADMIN | Audit-Log | Filter, CSV-Export |
| 11 | MUNICIPAL | Municipal-Dashboard | Region-Stats |
| 12 | alle | Header-Icons | Counter stimmen mit Server-Daten überein |
| 13 | alle | Mobile (<md) | Burger-Menü öffnet, alle Links erreichbar |
| 14 | alle | Role-Switcher | Bei Multi-Role-User sichtbar, Toggle persistiert |

**Befunde notieren** in `docs/superpowers/issues/ui-audit-welle-12-pre.md` (Status pro B-#: ✅ / ⚠️ / ❌).

Falls alles ✅: W12-11 abhaken, Welle 12 zu 100% done.
