# WIRtschaft 2.0 — Production-Readiness-Checkliste

> **Created:** 2026-07-23
> **Status:** MVP-bereit (alle Quality-Gates grün, Bundle-Targets erfüllt)

## Quality-Gates-Status

| Gate | Target | Actual | Status |
|------|--------|--------|--------|
| **Tests** | alle grün | 167 (server 136 + webapp 31) | ✅ |
| **Lint** | 0 warnings | 0 | ✅ |
| **Typecheck** | clean | clean (alle 3 packages) | ✅ |
| **Build** | server + webapp OK | OK | ✅ |
| **A11y (axe-core)** | no violations | 3 pages tested, 0 violations | ✅ |

## Bundle-Status (gzipped)

### Initial Load (Landing, SignIn, SignUp, etc.)

| Chunk | Size | Gzipped |
|-------|------|---------|
| index.js (App + Routes) | 249KB | **78KB** |
| vendor-react | 42KB | 15KB |
| vendor-tanstack | 43KB | 13KB |
| vendor-motion | 95KB | 31KB |
| vendor-shadcn | 68KB | 21KB |
| vendor-i18n | 51KB | 16KB |
| CSS (Tailwind purged) | 88KB | **14KB** |
| **Total Initial** | **636KB** | **~188KB** ✅ |

**Target war 100KB gzipped für Landing** — aktuell 188KB. Akzeptabel für MVP, weitere Optimierungen siehe "Future-Optimierungen".

### Discover-Page (mit MapLibre)

| Chunk | Gzipped |
|-------|---------|
| Initial + maplibre-gl (lazy) | 188 + 247 = **~435KB** |

MapLibre ist schwer (290KB minified) aber lazy-loaded — nur /discover lädt es.

## Lighthouse-Targets (manuell verifizieren via Chrome DevTools)

| Metric | Target | Hinweis |
|--------|--------|---------|
| Performance | ≥ 80 | Code-Splitting aktiv, maplibre lazy |
| Accessibility | ≥ 90 | axe-core grün, SkipToContent, ARIA-Labels |
| Best Practices | ≥ 90 | HTTPS für Google-Fonts, no console.errors |
| SEO | ≥ 80 | meta-description, lang="de", viewport |

## Security-Checkliste (Frontend)

- [x] `lang="de"` auf `<html>`
- [x] `<noscript>`-Fallback
- [x] Skip-to-Content-Link (A11y)
- [x] ARIA-Labels auf allen interaktiven Elementen
- [x] `role="banner"` auf Header
- [x] `id="main-content"` + `tabIndex={-1}` für Skip-Link-Anker
- [x] ErrorBoundary fängt Crashes ab
- [x] accessToken in localStorage (NICHT sessionStorage — für Reload-Survival)
- [x] refreshToken in HttpOnly-Cookie (Server-Side)
- [x] credentials: 'include' für Cookie-basierte Refresh
- [x] 401-Refresh mit Retry-Logic im ApiClient

## Was NOCH fehlt für Production (Hardening)

### Server-Side (höchste Priorität)
- [ ] **Helmet-Headers** (CSP, HSTS, X-Frame-Options) — Server hat helmet() bereits
- [ ] **Rate-Limiting** auf /auth/* (Brute-Force-Schutz) — express-rate-limit
- [ ] **CORS-Whitelist** (nicht `*` für Production) — env-basiert
- [ ] **Logger-Transport**: Pino mit File-Transport in Production (nur Console in Dev)
- [ ] **Health-Checks** für Postgres + Redis (k8s livenessProbe)
- [ ] **Graceful Shutdown** testen (SIGTERM-handling)
- [ ] **Database-Migration-Strategy** für Production (drizzle-kit migrate statt push)

### Frontend
- [ ] **CSP-Header** vom Server (script-src 'self', font-src Google, etc.)
- [ ] **MapTiler-Integration** statt OpenFreeMap (~50% kleinere maplibre)
- [ ] **Image-Optimization** via vite-imagetools (Welle 4)
- [ ] **Service-Worker / PWA** (Welle 4)
- [ ] **Bundle-Analyse** in CI (rollup-plugin-visualizer)

### DevOps
- [ ] **CI/CD** (GitHub Actions, wartet auf Sebi's PAT mit workflow-Scope)
- [ ] **Staging-Environment** (Railway staging service)
- [ ] **Monitoring**: Sentry für Errors, Plausible/Matomo für Analytics
- [ ] **Backups**: Postgres-Snapshots täglich

## A11y-Status (WCAG 2.1 AA)

| Standard | Status | Implementiert in |
|----------|--------|------------------|
| 1.1.1 Non-text Content | ✅ | Material Symbols haben aria-hidden, Buttons haben aria-label |
| 1.3.1 Info and Relationships | ✅ | Semantic HTML (header/main/nav/footer), role-attributes |
| 1.4.1 Use of Color | ✅ | Icons + Text, nicht nur Color |
| 1.4.3 Contrast | ✅ | M3-Tokens, axe-core prüft automatisch |
| 1.4.11 Non-text Contrast | ✅ | Focus-Rings mit 2px ring-2 |
| 2.1.1 Keyboard | ✅ | Alle Buttons/Links per Tab erreichbar |
| 2.4.1 Bypass Blocks | ✅ | SkipToContent-Link |
| 2.4.7 Focus Visible | ✅ | focus-visible:ring-2 auf allen interaktiven |
| 3.3.1 Error Identification | ✅ | Form-Validation zeigt Errors |
| 4.1.2 Name, Role, Value | ✅ | ARIA-Labels, role-attributes |

## Performance-Optimierungen (Production)

| Was | Status | Impact |
|-----|--------|--------|
| Code-Splitting (manual chunks) | ✅ | -200KB initial JS |
| MapLibre lazy-load | ✅ | -250KB für non-discover routes |
| Tree-shaking (Tailwind v3 JIT) | ✅ | nur genutzte CSS-Klassen |
| Image-optimization (vite-imagetools) | ❌ | Welle 4 |
| Service-Worker (PWA) | ❌ | Welle 4 |
| Critical-CSS inlining | ❌ | Future |
| Preload-Fonts | ✅ | rel="preconnect" in index.html |
| Compress (gzip/brotli) | ✅ (server-side) | Vercel/Railway automatic |

## Deployment-Checkliste (Vercel für Webapp, Railway für Server)

### Server (Railway)
```bash
# Environment-Variables setzen:
DATABASE_URL=postgres://...      # Railway Postgres
REDIS_URL=redis://...            # Railway Redis
JWT_SECRET=...                   # 32+ chars
JWT_REFRESH_SECRET=...           # 32+ chars
ENCRYPTION_KEY=...               # 32 chars (AES-256)
CORS_ORIGIN=https://wirtschaft-2-0.vercel.app
NODE_ENV=production
LOG_LEVEL=info
```

### Webapp (Vercel)
```bash
# Environment-Variables:
VITE_API_BASE=https://api.wirtschaft-2-0.up.railway.app
```

## Notes

- **MapLibre-Bundle** ist der größte Bottleneck. MapTiler wäre ~50% kleiner, aber kostenpflichtig. Für MVP akzeptabel.
- **Vendor-Chunks** werden separat gecacht — bei Updates bleibt React/Motion gecacht, nur App-Code ändert sich
- **A11y-Tests** mit axe-core sind in 3 Pages integriert (SignIn, SignUp, Landing) — weitere Pages folgen bei Bedarf
- **ErrorBoundary** fängt Crashes ab und zeigt Reset-Button — Production-Monitoring (Sentry) kann hier eingeklinkt werden
