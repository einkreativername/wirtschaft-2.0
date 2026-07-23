# ADR-0008: MVP-Scope (Full vs. Reduced Feature-Set)

- **Status:** ~~Accepted~~ → **Superseded by Rev1: Accepted (Expanded Landing + Public-Pages)**
- **Datum:** 2026-07-23 (Rev1: 2026-07-23)
- **Kontext:** WIRtschaft 2.0 hat 22 Kernfeatures (Auth, 4-Rollen, Produkte, Offers, Stock, Pickup, Cart, Stripe, Order-State-Machine, Map, Search, Producer-Matching, Beta-Signup, Analytics, PWA, Notifications, Uploads, Email, Onboarding). Voller Scope = 8-12 Wochen. Reduzierter Scope = 4-5 Wochen mit Kernfeatures.

## Decision

**Reduced MVP (5+3 Kernfeatures)** für Welle 1-5, Rest in Welle 6+ nach MVP-Launch.

Konkret:

### In MVP (Wellen 1-5):
1. **Auth** (Email+Passwort, Google OAuth) — Welle 1
2. **User-Profile** (Consumer, Producer, Municipal, Admin) — Welle 1+2
3. **Catalog** (Produkte, Offers, Stock-Ledger) — Welle 2
4. **Pickup** (Locations, Slots, Inventory) — Welle 2
5. **Cart + Order** (Multi-Producer-Cart, Stripe-Split, Order-State-Machine) — Welle 2+3
6. **Map-Discovery** (eine Map-Integration, 50km-Radius) — Welle 5
7. **Search** (Volltext + Filter) — Welle 2 (als API), Welle 5 (als UI)
8. **Webapp-Shell** (Auth-Context, Rollen-Shells, PWA) — Welle 4

### In Welle 6+ (Post-MVP):
- **Beta-Signup** (Marketing-Lead-Capture) — Welle 6
- **Analytics** (Aggregator-Worker) — Welle 6
- **Admin-Dashboard** (User/Producer-Verify/Settings) — Welle 6
- **Marketing-Pages** (Landing, Legal) — Welle 6 (**expanded, siehe Rev1**)
- **Notifications** (In-App, Push-Vorbereitung) — Welle 2 (Service), Welle 6 (UI)
- **AI-Optin** (Schema only) — Welle 1 (Schema), kein UI
- **Municipal-Features** (Region-Stats, Verify-Queue, Reports) — Welle 6 (per ADR-0004-Rev1)

## Rev1 (2026-07-23): Landing + Public-Pages erweitert

**Auslöser:** Evaluation von dev.digital-dorf.de (1.0-Production) zeigt:
- **Landing ist 8 Sections, nicht 4** (Hero+Trust, ValueProp, TargetGroups, HowItWorks, Impact, Testimonials, Newsletter, Footer)
- **8 Public-Pages fehlen im 2.0-Plan** (about, careers, press, blog, community, status, pwa-settings, help/offline)
- **3 Target-Groups** auf Landing (Konsumenten, Produzenten, Kommunen) — Municipal muss bleiben (per ADR-0004-Rev1)

### Rev1 Änderungen zu Welle 6

| Plan | Update |
|---|---|
| **Welle 6 Plan 04** (Marketing-Landing) | 4 → **8 Sections** + Footer mit 6 Spalten + Trust-Indicators + Testimonials + Newsletter-Capture |
| **Neuer Welle 6 Plan 07** (Public-Pages) | 8 Pages: `/about`, `/careers`, `/press`, `/blog`, `/community`, `/status`, `/pwa-settings`, `/help/offline` |
| **Welle 4 Plan 02** (TanStack+Auth) | + **CookieConsentBanner**-Component |
| **Welle 4 Plan 02** (TanStack+Auth) | + **Beta-Banner**-Component (Smart-Timing wie 1.0) |
| **Welle 4 Plan 01** (Vite-PWA) | + **vite-imagetools** für Image-Optimization |
| **Welle 4 Plan 04** (UI-i18n) | Lucide → **Material Symbols Rounded** (Variable Font) |
| **Tokens** | `tokens-light.json` enthält **beide** Primaries: `#347356` (WIRtschaft-Grün, geplant) + `#059669` (emerald, 1.0-Stand). Default: `#347356` (konsistent mit 1.0-Backend-Farbe) |

### Aufwand-Update

- Original-Rev0: 8-12 Wochen
- **Mit Rev1 + ADR-0004-Rev1: 9-13 Wochen** (+1 Woche für Municipal-Features + Public-Pages)

## Consequences

### Positiv
- MVP in 4-5 Wochen (statt 8-12)
- User können 1.0 ablösen sobald MVP stabil läuft
- Inkrementelles Feature-Add basierend auf User-Feedback
- Weniger Risiko (kleinere Surface)
- **Rev1:** Marketing-Story bleibt konsistent mit 1.0 (3 Target-Groups, 8 Sections)
- **Rev1:** User-Conversion-Pfad bleibt erhalten (kein Drop bei Cutover)

### Negativ
- Erstmal ohne Beta-Signup (Marketing-Lead-Generation leidet)
- Erstmal ohne Analytics (kein User-Behavior-Tracking)
- Admin muss direkt in DB arbeiten für Producer-Verifikation
- **Rev1:** +1 Woche Aufwand für Municipal-Features + Public-Pages

### Mitigations
- Beta-Signup kann als 1.0-Subdomain weiterlaufen bis 2.0 Welle 6 fertig
- Admin-Tasks via 1.0-UI oder direkt Supabase-Studio
- Analytics: einfaches Server-Log-Aggregat reicht für MVP
- **Rev1:** Public-Pages können mit statischem Markdown starten, CMS in 3.0

## Alternatives Considered

### Full Scope (alle 22 Features)
- 8-12 Wochen, alles drin
- Vorteile: keine 2-Phasen-Migration
- Nachteile: länger bis Production-Cutover, höheres Risiko
- **Verworfen**, weil Time-to-Market wichtiger

### Minimaler MVP (nur Auth + Catalog + Cart)
- 2-3 Wochen
- Vorteile: sehr schnell
- Nachteile: kein Order-Flow, kein Payment, kein Producer
- **Verworfen**, weil ohne Payment kein Wert für User

### Public-Pages weglassen (Status quo)
- 4 Sections Landing bleibt
- **Verworfen Rev1**, weil 1.0-Frontend etablierte Marketing-Story hat
- Reversion-Option: Wenn 1.0-Landing-Sections tatsächlich nicht conversion-critical sind, könnte man auf 4 Sections zurückgehen

## Notes
- Lexiclaw wurde inkrementell gebaut (MVP nach ~2 Wochen, Features danach)
- DigitalDorf ist selbst Minimal-Version (User, Locations, Products)
- Sebi hat 2026-07-23 entschieden: "MVP mit den 5 Kernfeatures, Rest danach"
- **Rev1 (2026-07-23):** Erweitert nach 1.0-Evaluation. Sebi: "Landing 1:1 wie 1.0, Public-Pages mitnehmen"

## Status Update
- 2026-07-23: Accepted (Reduced MVP)
- 2026-07-23 (Rev1): Accepted (Expanded Landing + Public-Pages + Municipal)
