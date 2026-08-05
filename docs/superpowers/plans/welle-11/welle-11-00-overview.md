# Welle 11 Plan 00: Overview — Operations + Email-Polish + Engagement

> **Erstellt:** 2026-08-05
> **Status:** Draft
> **Geschätzt:** 6-7 Tage (9 Sub-Plans)
> **Spec-driven:** Spec zuerst, dann Implementation (Lesson aus Welle 10)

## Ziel

Welle 10 hat die User-Administration für "Digital Dorflife" komplettiert. Welle 11 erweitert in drei Dimensionen:

**A — Operations (Welle-10-Fortsetzung):** Sichtbarkeit + Benachrichtigung für die Dorflife-Infrastruktur
- Edge-Node-Health-Dashboard (Live-Status)
- Pilot-Region-Notifications (Email bei ACTIVE-Status)
- Audit-Log-Search-UI (Admin-Filter)

**B — Email + Marketing Polish:** Conversion-optimierte Email-Experience
- Email-Templates (MJML + Resend, 10 Templates, i18n de+en)
- Newsletter-Subscribe-UI (Backend)
- Plausible Custom Events UI

**C — User-Engagement-Plus:** Sticky-Features
- Favorites-Notifications (Push wenn favoriter Group neues Produkt postet)
- Review-Helpful-Votes
- Producer-Group-Activity-Feed

## Sub-Plans

| # | Plan | Block | Schätzung | Status |
|---|------|-------|-----------|--------|
| 11-1 | Edge-Node-Health-Dashboard | A | 1 Tag | ✅ DONE (PR #4) |
<<<<<<< HEAD
| 11-2 | Pilot-Region-Notifications | A | 0.5 Tage | ✅ DONE (PR folgt) |
| 11-3 | Audit-Log-Search-UI | A | 0.5 Tage | TODO |
=======
| 11-2 | Pilot-Region-Notifications | A | 0.5 Tage | ✅ DONE (PR folgt) |
| 11-3 | Audit-Log-Search-UI | A | 0.5 Tage | ✅ DONE (PR folgt) |
>>>>>>> 7d553252 (feat(welle-11-02): Pilot-Region-Notifications (Email bei ACTIVE/ARCHIVED))
| 11-4 | Email-Templates (MJML) | B | 1.5 Tage | TODO |
| 11-5 | Newsletter-Subscribe-UI | B | 0.5 Tage | TODO |
| 11-6 | Plausible Custom Events UI | B | 0.5 Tage | TODO |
| 11-7 | Favorites-Notifications | C | 0.5 Tage | TODO |
| 11-8 | Review-Helpful-Votes | C | 0.5 Tage | ✅ DONE (PR folgt) |
| 11-9 | Producer-Group-Activity-Feed | C | 1 Tag | ✅ DONE (PR #11) |

## Tech-Stack

- **Backend:** Express + Drizzle + Zod (wie bisher)
- **Frontend:** React 19 + TanStack Query + react-helmet-async (neu aus Welle 9)
- **Email:** MJML → HTML + Resend (Production) / Pino-Logger (Dev)
- **Charts:** Recharts (für Edge-Node Uptime-Graphs)
- **WebSocket:** bereits in Welle 9 #9.3 für Realtime-Updates

## Dependencies (existieren bereits)

- `edgeNodeService` (Welle 10)
- `pilotService` (Welle 10)
- `auditService` (Welle 10)
- `emailService` (Welle 7, 4 Order-Trigger)
- `favoriteService` (Welle 7)
- `reviewService` (Welle 7)
- `notificationService` (Welle 7, inkl. pushSubscription)

## Neue Dependencies

- `mjml` (für 11-4 Email-Templates) — ~5MB, nur server
- `@types/mjml` (devDep)

## Implementation Order

Empfohlene Reihenfolge basierend auf User-Value + Risk:

1. **11-1 Edge-Node-Health-Dashboard** — direkt sichtbar für Municipal-Admins (Pilot-Region-Tauglichkeit)
2. **11-3 Audit-Log-Search-UI** — DSGVO-relevant, Admin braucht das für Compliance
3. **11-2 Pilot-Region-Notifications** — schließt Pilot-Region-Loop
4. **11-8 Review-Helpful-Votes** — klein, hoher Trust-Wert
5. **11-7 Favorites-Notifications** — Engagement-Boost
6. **11-4 Email-Templates** — Conversion-Engine (groß, viel Render-Test)
7. **11-5 Newsletter-Subscribe-UI** — Marketing
8. **11-6 Plausible Custom Events UI** — Analytics
9. **11-9 Producer-Group-Activity-Feed** — Engagement-Feed (groß, neue Tabelle)

## Acceptance (für Welle 11 gesamt)

- [ ] Alle 9 Sub-Plans implementiert
- [ ] Tests grün (Ziel-Coverage: auth/order/payment 90%, geo 95%, global 70%)
- [ ] `pnpm lint` + `pnpm typecheck` 0/0
- [ ] E2E-Test für Mindestens-Flow: Pilot-Region ACTIVE → Email → Audit-Log-Entry
- [ ] Lighthouse bleibt ≥ 90 (außer Performance in Preview, das bleibt 60+)

## Out-of-Scope

- Multi-Tenant-Isolation (Edge-Nodes-Region-Scoping) → Welle 12+
- Real-User-Monitoring (RUM) → Welle 12+
- Edge-Node Auto-Scaling → Welle 13+
- AI-Agent-Features (Welle 12 hat begonnen, siehe Dorflife-Blueprint)
