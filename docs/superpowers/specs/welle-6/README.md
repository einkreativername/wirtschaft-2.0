# Welle 6 Spec: Admin + Marketing + Analytics + Public-Pages

> **Status:** Rev1 (2026-07-23) | **Dauer:** 1.5 Wochen
> **Ziel:** Admin-Dashboard, Marketing-Landing (8 Sections), Analytics-Tracking, Public-Pages (8 Pages), Municipal-UI voll
> **Quelle:** dev.digital-dorf.de-Evaluation → Municipal-Status, Landing-Umfang, Public-Pages, Material-Symbols

## Scope

| # | Plan | Aufwand | Notes |
|---|---|---|---|
| 1 | Admin-Dashboard + User-Management | 1.5 Tage | Municipal-Dashboard inkludiert (siehe ADR-0004 Rev1) |
| 2 | Admin-Producer-Verification + Moderation | 1.5 Tage | Municipal-Verify-Queue (Region-spezifisch) |
| 3 | Admin-Beta-Signups + Media + Settings | 1 Tag | — |
| 4 | Marketing-Landing (8 Sections) + Beta-Signup-Form | 2 + 1.5 Tage | Rev1: 4 → 8 Sections, Municipal prominent |
| 5 | Analytics-Tracker + Aggregator-Worker | 1.5 Tage | — |
| 6 | Legal-Pages (Imprint, Terms, Privacy, Cookies) | 0.5 Tage | — |
| 7 | **Public-Pages (8 Pages)** — NEU | 1.5 Tage | Rev1: about, careers, press, blog, community, status, pwa-settings, help/offline |

**Total: 11.5 Tage (~ 2.3 Wochen)**

**Aufschlüsselung Rev1:**
- Original (Rev0): 7 Tage
- + Municipal-UI voll: +2 Tage (verteilt auf Plan 01 + 02)
- + Landing 4 → 8 Sections: +1.5 Tage (Plan 04)
- + Public-Pages: +1.5 Tage (Plan 07 NEU)
- + Material-Symbols-Migration: +0.5 Tage (Welle 4, nicht hier)

## Architektur

```
src/pages/admin/         # 6 Pages (Dashboard, Users, Producers, Products, BetaSignups, Settings)
├── MunicipalDashboard.tsx   # NEU: Region-Stats für Municipal-Rolle
├── VerifyQueue.tsx          # NEU: Region-spezifische Producer-Verifikation
src/pages/marketing/     # 9 Pages (Landing mit 8 Sections, Beta-Signup, Imprint, Terms, Privacy, Cookies)
src/pages/public/        # 8 Pages (NEU in Rev1)
├── About.tsx, Careers.tsx, Press.tsx
├── Blog.tsx, BlogPost.tsx
├── Community.tsx
├── Status.tsx
├── PwaSettings.tsx
└── help/Offline.tsx
src/components/admin/    # DataTable, FilterPanel, ActionButtons, MunicipalStatsCard
src/components/marketing/
├── landing/                # 8 Section-Komponenten
│   ├── HeroTrust.tsx
│   ├── ValuePropositionGrid.tsx
│   ├── TargetGroupsSplit.tsx   # Municipal prominent (Primary-Background)
│   ├── HowItWorks.tsx
│   ├── ImpactStats.tsx
│   ├── Testimonials.tsx
│   ├── NewsletterCTA.tsx
│   └── Footer6Column.tsx
├── BetaSignupForm.tsx
└── LogoCloud.tsx
src/components/public/   # AboutHero, MunicipalSection, TeamGrid, PwaSettingRow
src/lib/analytics/       # Browser-Tracker + Aggregator-Worker
src/content/             # Markdown-driven Content (i18n: de + en)
├── landing/
├── public/
│   ├── about/, careers/, press/, blog/, community/, help/
```

## Definition of Done

### Admin
- [ ] Admin-Dashboard mit Stats (User, Producer, Orders, Revenue)
- [ ] **Municipal-Dashboard** mit Region-Stats (NEU in Rev1)
- [ ] User-Management (Liste, Verifikation, Aktivierung/Deaktivierung)
- [ ] Producer-Verifikations-Queue (Region-spezifisch für Municipal)
- [ ] Product-Moderation
- [ ] Beta-Signup-Lead-Liste
- [ ] Media-Library
- [ ] Platform-Settings

### Marketing
- [ ] **Marketing-Landing mit 8 Sections** (Rev1):
  1. Hero + Trust (mit LogoCloud)
  2. ValuePropositionGrid (6 USPs)
  3. **TargetGroupsSplit** (Consumer / Producer / **MUNICIPAL prominent**)
  4. HowItWorks (3 Schritte)
  5. ImpactStats (4 Big-Number-Kacheln)
  6. Testimonials (3-6 Zitate)
  7. **BetaSignupForm** (Anchor `#beta-signup`)
  8. NewsletterCTA + Footer6Column
- [ ] Beta-Signup-Form (POST /api/beta-signup)
- [ ] **CookieConsentBanner** (Welle 4 Plan 02)
- [ ] **Beta-Banner mit Smart-Timing** (Welle 4 Plan 02)
- [ ] **vite-imagetools** Hero-Image mit AVIF+WebP srcSet (Welle 4 Plan 01)

### Public-Pages (NEU in Rev1)
- [ ] **8 Public-Pages**: /about, /careers, /press, /blog, /community, /status, /pwa-settings, /help/offline
- [ ] **About-Page** mit Municipal-Section (`id="municipal"`, Anchor für Landing-CTA)
- [ ] **Blog** mit Markdown-Liste + Detail-Page (gray-matter Frontmatter)
- [ ] **Status-Page** mit Live-Polling (30s-Interval)
- [ ] **PWA-Settings** mit Auth-Guard + Cache-Management
- [ ] Footer-6-Spalten verlinkt alle Public-Pages (Company, Resources, Producers, Legal, Contact)

### Legal
- [ ] Imprint, Terms, Privacy, Cookies (jeweils im Footer verlinkt)

### Analytics
- [ ] Browser-Tracker (Events: pageview, cta-click, signup-started, signup-completed)
- [ ] Aggregator-Worker (BullMQ, daily rollup)
- [ ] DSGVO-konform (CookieConsent steuert Tracker-Aktivierung)

### Querschnitt
- [ ] **Material Symbols Rounded** für alle Icons (kein Lucide)
- [ ] **Beide Primary-Colors** als Token: #347356 (Default) + #059669 (Alt)
- [ ] i18n (de + en) für alle Pages und Content
- [ ] SEO-Meta-Tags per Page
- [ ] Tests: ≥ 70% Coverage
- [ ] All Quality-Gates PASSED

## Rev1-Änderungen (vs. Rev0)

| Bereich | Rev0 | Rev1 | Grund |
|---------|------|------|-------|
| Municipal-Status | Stub (Landing only) | **Voll** (Dashboard, Verify-Queue, Civic-Reports) | dev.digital-dorf.de hat echte Municipal-UI |
| Landing-Umfang | 4 Sections | **8 Sections** | Volle Marketing-Coverage inkl. Municipal |
| Public-Pages | 0 (nur Legal) | **8 Pages** | dev.digital-dorf.de hat 8 Public-Pages, 2.0 fehlten sie |
| Icon-System | Lucide-React | **Material Symbols Rounded** | Bessere M3-Integration, variable Font, riesige Bibliothek |
| Primary-Color | #347356 (geplant) | **#347356 + #059669 (1.0-emerald)** | A/B-Testing + Multi-Brand-Option, Default bleibt #347356 |
| Cookie-Consent | nicht vorhanden | **CookieConsentBanner (3-stufig)** | DSGVO-Compliance |
| Beta-Banner | nicht vorhanden | **Smart-Timing (delay 2.5s, re-show 30/90 Tage)** | Conversion-Optimierung |
| Image-Optimization | nicht geplant | **vite-imagetools (AVIF+WebP)** | Performance + SEO |
| Aufwand | 7 Tage | **11.5 Tage** | +4.5 Tage durch Rev1-Erweiterungen |

## Notes

- 8 Sections sind das Maximum ohne dass die Landing zu lang wird (Scroll-Tiefe ca. 6-8 Viewports auf Desktop)
- Municipal-CTA geht zu `/about#municipal` statt zu Beta — separater Sales-Funnel für B2G
- Public-Pages sind Markdown-driven → Sebi kann ohne Deploy neuen Content hinzufügen
- PWA-Settings ist die einzige "Public"-Page mit Auth-Guard (für sensible Operationen)
- Material Symbols Migration beginnt in Welle 4 Plan 04 und setzt sich in allen Wellen fort (große Suche `rg "lucide-react"` nach Welle 4 sollte 0 ergeben)
