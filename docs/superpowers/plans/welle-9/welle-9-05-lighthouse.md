# Welle 9 Plan 05: Lighthouse-Audit + Performance-Optimierung

> **Erstellt:** 2026-08-05
> **Status:** In Progress
> **Geschätzt:** 0.5–1 Tag
> **Spec-driven:** Spec zuerst (`specs/welle-9/README.md`), dann Implementierung

## Goal

Die Webapp erreicht in Production Lighthouse-Scores von:

| Kategorie | Ziel | Warum |
|---|---|---|
| **Performance** | ≥ 90 | Mobile-First, Pilot-Region-Nutzer oft auf 3G |
| **Accessibility** | ≥ 95 | WCAG 2.1 AA — Municipal-Pilot verlangt das |
| **Best Practices** | ≥ 90 | HTTPS-only, keine deprecated APIs |
| **SEO** | ≥ 90 | Marketing-Landing + Public-Pages |
| **PWA** | ≥ 90 | Install-Prompt + Offline-Basis |

## Tech-Stack & Tools

- **Lighthouse-CLI** (`lighthouse` als devDep, headless Chrome)
- **Target:** Production-Build via `pnpm build` + `pnpm preview`
- **Report-Format:** HTML + JSON für CI-Integration
- **CI-Integration:** Welle 9 #9.5 + DevOps #D.5 (später via `.github/workflows/lighthouse.yml`)

## Sub-Tasks

### 9-05.1 — Performance ≥ 90

**Aktuelle Hot-Spots (typische Findings):**
- Hero-Image unkomprimiert
- Bundle-Size (Recharts, MapLibre, Motion → tree-shaking + dynamic imports)
- Font-Loading (Material Symbols Rounded muss preloaded werden)
- Third-Party (Sentry, Plausible — async load)
- Cache-Control-Header auf static assets

**Fixes:**
- `vite-imagetools` für AVIF/WebP (bereits in Welle 4, welle-4-03)
- Code-Splitting via `React.lazy()` für `/admin/*`, `/producer/*`, `/municipal/*`
- `<link rel="preload">` für Critical-Fonts
- Service-Worker-Cache für static assets (siehe PWA unten)

**Acceptance:**
- LCP < 2.5s
- FID < 100ms
- CLS < 0.1
- Bundle-Size (main chunk) < 250KB gzipped

### 9-05.2 — Accessibility ≥ 95

**Typische Findings:**
- Icon-Buttons ohne `aria-label`
- Color-Contrast (Dorflife-Pixel-Art-Theme hat niedrigen Contrast in einigen Bereichen)
- Skip-Link fehlt
- Form-Inputs ohne `<label for>` oder `aria-labelledby`
- Modal/Drawer ohne Focus-Trap

**Fixes:**
- Skip-Link-Component in `AppShell.tsx`
- Alle Icon-Buttons mit `aria-label` (Linter-Regel)
- Focus-Trap für `UserDetailDrawer`, `MunicipalProfileForm`
- Live-Region für Notifications (`<div aria-live="polite">`)
- `vitest-axe` Tests in Storybook/CI

**Acceptance:**
- 0 axe-core violations
- Alle Form-Inputs mit Label
- Tab-Order logisch
- Screen-Reader-Test (VoiceOver) für Kern-Flows

### 9-05.3 — PWA ≥ 90

**Vorbereitung (Welle 4 #63 PWA-Setup):**
- `manifest.webmanifest` muss existieren (icons, name, theme_color, start_url)
- Service-Worker für Offline-Cache
- Install-Prompt-UI

**Fixes:**
- `vite-plugin-pwa` mit Workbox-Integration
- Runtime-Caching für Google-Fonts + Plausible (no-CORS)
- Offline-Fallback-Page (`/help/offline`)
- iOS-Add-to-Home-Screen-Hint

**Acceptance:**
- `manifest.webmanifest` valid (Lighthouse PWA-Audit passes)
- Service-Worker registriert (`navigator.serviceWorker.controller !== null` in Production)
- Install-Prompt erscheint auf Android-Chrome

### 9-05.4 — Best Practices ≥ 90

**Fixes:**
- CSP-Header (bereits in helmet, #P.7)
- `console.error` aus Production-Code (siehe ErrorBoundary)
- Deprecated APIs (z.B. `substr` → `substring`)

### 9-05.5 — SEO ≥ 90

**Fixes:**
- `react-helmet-async` für dynamische Meta-Tags
- `og:image` + `twitter:card` für jede Page
- Structured-Data (JSON-LD) für Organization + Product
- `robots.txt` + `sitemap.xml` generiert

**Hinweis:** Branding #B.10 (OG-Meta bei Brand-Wechsel) hängt eng hiermit zusammen — wird im selben Commit erledigt.

## Implementation Approach

1. **Baseline fahren** — vor allen Fixes Lighthouse-Run auf `pnpm preview` → Score speichern
2. **PWA-Skeleton** — `vite-plugin-pwa` + `manifest.webmanifest` anlegen (größter Effekt)
3. **Performance** — Code-Splitting + Image-Optimization (vite-imagetools)
4. **A11y** — Skip-Link + aria-labels + Focus-Traps
5. **SEO** — react-helmet-async + og:* Meta-Tags
6. **Best-Practices** — kleine Fixes (CSP, console.*, deprecated)
7. **Verification** — finale Lighthouse-Run, alle Ziele ≥ Zielwert
8. **CI-Integration** — `scripts/quality/lighthouse.sh` für spätere #D.5

## Files

- **Create:**
  - `apps/webapp/vite.config.ts` (PWA-Plugin-Config)
  - `apps/webapp/public/manifest.webmanifest`
  - `apps/webapp/public/sw.js` (oder via Workbox auto-generated)
  - `apps/webapp/src/components/a11y/SkipLink.tsx`
  - `apps/webapp/src/components/seo/MetaTags.tsx` (helmet wrapper)
  - `apps/webapp/src/hooks/useFocusTrap.ts`
  - `scripts/quality/lighthouse.sh`
  - `docs/superpowers/specs/welle-9/README.md`

- **Modify:**
  - `apps/webapp/src/main.tsx` (PWA-Registration)
  - `apps/webapp/src/components/layout/AppShell.tsx` (Skip-Link)
  - `apps/webapp/src/pages/*/index.tsx` (Lazy-Loading via React.lazy)
  - `apps/webapp/index.html` (Preload Critical-Fonts, Theme-Color, og:* defaults)
  - `package.json` (lighthouse devDep)
  - `apps/webapp/vitest.config.ts` (axe-core Setup)
  - `docs/superpowers/plans/welle-9/welle-9-00-overview.md` (Status → DONE)

## Verification Checklist

- [ ] Lighthouse Performance ≥ 90
- [ ] Lighthouse Accessibility ≥ 95
- [ ] Lighthouse Best Practices ≥ 90
- [ ] Lighthouse SEO ≥ 90
- [ ] Lighthouse PWA ≥ 90
- [ ] `pnpm lint` + `pnpm typecheck` grün
- [ ] `pnpm build` erfolgreich
- [ ] axe-core Tests in Storybook
- [ ] Service-Worker registriert in Production-Build
- [ ] `manifest.webmanifest` valid (PWA-Audit grün)

## TDD-Strategy

- Performance: nicht direkt TDD, aber Metriken im CI als Gate
- A11y: vitest-axe Tests per Component → red-green
- PWA: Smoke-Test (PWA-Audit via Lighthouse) + Manifest-Validation
- SEO: Helmet-Render-Tests (react-helmet-async hat Testing-Utilities)

## Out-of-Scope

- **CI-Integration in GitHub Actions** — DevOps #D.5 (separates Ticket)
- **Real-User-Monitoring (RUM)** — Welle 11+
- **Advanced Caching-Strategies** (Stale-While-Revalidate) — könnte in 9-05 mit rein, low prio

## Dependencies

- `vite-plugin-pwa` (neu, ~10KB)
- `workbox-window` (neu, ~5KB)
- `react-helmet-async` (neu, ~10KB)
- `lighthouse` (devDep, ~150MB)
- `vitest-axe` (devDep, bereits installiert)
