# W13-5 — Performance-Pass (Lighthouse 90+)

> **Status:** Draft
> **Aufwand:** 1d (optional)
> **Spec:** `docs/superpowers/specs/welle-13.md` (AD-13.3)

## Goal

Lighthouse-Score ≥ 90 auf der Landing-Page (`/`) für Performance, A11y, Best Practices, SEO. Plus messbar bessere Ladezeiten auf den Haupt-Views.

## Scope

### A. Code-Splitting (AD-13.3)

Aktuell: `vendor-maplibre` ist 947 KB und wird im initialen JS-Bundle geladen, obwohl nur `/discover` Map nutzt.

| Datei | Änderung |
|---|---|
| `apps/webapp/src/pages/discover/DiscoverPage.tsx` | `MapView` via `React.lazy()` importieren |
| `apps/webapp/src/pages/groups/producer/GroupDashboard.tsx` | Recharts via `React.lazy()` |
| `apps/webapp/src/pages/municipal/MunicipalDashboard.tsx` | Recharts via `React.lazy()` |
| `apps/webapp/src/pages/orders/producer/ProducerOrdersKanbanPage.tsx` | @dnd-kit via `React.lazy()` |

Erwartete Reduktion: initialer JS-Bundle von ~2.5 MB → ~1.2 MB (50% kleiner).

### B. Image-Optimierung

- `<img>` Tags → wann immer möglich `<OptimizedImage>` (existiert in `components/ui/`) für AVIF/WebP
- Hero-Image der Landing: explizit `loading="eager"` + `fetchpriority="high"`
- Below-fold Images: `loading="lazy"`
- Preload-Fonts: Google Fonts bereits via `workbox` runtime cache

### C. Web-Vitals Tracking

- `web-vitals` Library hinzufügen
- `reportWebVitals` sendet an Plausible (Custom-Event) wenn `VITE_PLAUSIBLE_SCRIPT` gesetzt
- Tracking: LCP, FID, CLS, INP, TTFB
- Dashboard in Plausible: `web_vital` Events mit `name` Property

### D. PWA-Performance

- Service Worker pre-cache (existiert, 31 entries, 4.2 MB)
- Runtime-Cache für Google Fonts (existiert)
- Runtime-Cache für Map-Tiles (neu, 50 MB Limit, 30d TTL)
- Runtime-Cache für Produkt-Bilder (neu, 100 entries, 7d TTL)

### E. Lighthouse-Audit-Skript

| Datei | Zweck |
|---|---|
| `scripts/lighthouse-audit.sh` | Führt Lighthouse auf URL aus, parse Score, Exit-Code != 0 wenn < 90 |
| `.github/workflows/lighthouse.yml` | CI-Workflow (optional, später) |

## Implementation

```
apps/webapp/src/
  pages/discover/DiscoverPage.tsx               (MODIFY — React.lazy)
  pages/groups/producer/GroupDashboard.tsx      (MODIFY — React.lazy)
  pages/municipal/MunicipalDashboard.tsx        (MODIFY — React.lazy)
  pages/orders/producer/ProducerOrdersKanbanPage.tsx (MODIFY)
  lib/web-vitals.ts                              (NEU)
  App.tsx                                        (MODIFY — reportWebVitals init)
apps/webapp/vite.config.ts                       (MODIFY — manualChunks verfeinern)
scripts/
  lighthouse-audit.sh                            (NEU)
```

## Acceptance

- [ ] `React.lazy()` für MapView, ReCharts, dnd-kit
- [ ] Initial-JS-Bundle ≤ 1.5 MB gzipped (vorher ~2.5 MB)
- [ ] Lighthouse-Score ≥ 90 auf `/` (Performance, A11y, Best Practices, SEO)
- [ ] Lighthouse-Score ≥ 85 auf `/discover` (Map-Lastig)
- [ ] Lighthouse-Score ≥ 90 auf `/signin` (Login-Flow)
- [ ] Web-Vitals-Tracking: LCP, FID, CLS, INP an Plausible (wenn DSN)
- [ ] Runtime-Cache für Map-Tiles (50 MB Limit)
- [ ] Runtime-Cache für Produkt-Bilder (100 entries, 7d)
- [ ] `lighthouse-audit.sh` Skript funktioniert
- [ ] Typecheck, Lint, Tests grün

## Nice-to-Have (außerhalb Scope, für W14)

- Echte CDN-Integration (Cloudflare/Vercel-Edge)
- Server-Side-Rendering für Landing (Vite-SSR)
- Image-Optimization-Provider (Cloudinary/imgix)
- Database-Query-Optimization
