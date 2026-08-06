# DevOps #D.4 — Bundle-Check (rollup-plugin-visualizer + size-limit)

## Goal

Webapp-Bundle-Größen sichtbar machen und gegen Regressions absichern.

- **Visualizer:** interaktive Treemap (`dist/stats.html`) zeigt, welche Module wie viel zum finalen Bundle beitragen
- **size-limit:** harte Größen-Budgets pro Vendor-Chunk, brechen Builds/Lint bei Überschreitung
- **CI-Integration:** Hook ist gesetzt; sobald #D.1 CI/CD-Pipeline steht, läuft `pnpm size` automatisch

## Bestehend

- `apps/webapp/vite.config.ts` hat `manualChunks` für alle Vendor-Gruppen (vendor-react, vendor-maplibre, vendor-recharts, vendor-sentry, vendor-tanstack, vendor-motion, vendor-shadcn, vendor-i18n, vendor-misc)
- `chunkSizeWarningLimit: 600` ist gesetzt (maplibre-getrieben)
- Lighthouse bereits als devDep vorhanden
- Kein Bundle-Visualizer, keine harten Size-Gates

## Was fehlt

1. **`rollup-plugin-visualizer`** devDep
2. **Visualizer-Plugin** in `vite.config.ts` (nur im Build-Mode, default gzip-Treemap)
3. **`size-limit` + `@size-limit/file`** devDeps
4. **`.size-limit.json`** mit Budgets pro Vendor-Chunk + Main-Bundle
5. **`size` script** in `package.json` (`size-limit` ruft build auf)
6. **Doku-Notiz** in AGENTS.md / Webapp-README (wo ist die Treemap, wie Limits lesen)

## Implementation

### 1. devDeps hinzufügen

```bash
pnpm --filter @wirtschaft/webapp add -D \
  rollup-plugin-visualizer \
  size-limit \
  @size-limit/file
```

### 2. `apps/webapp/vite.config.ts` ändern

Plugin nur in Production-Build:

```ts
import { visualizer } from 'rollup-plugin-visualizer';

// ... in plugins:
...(process.env.NODE_ENV === 'production' || process.env.ANALYZE === 'true'
  ? [visualizer({
      filename: 'dist/stats.html',
      gzipSize: true,
      brotliSize: true,
      template: 'treemap',
    })]
  : []),
```

### 3. `.size-limit.json` im webapp-Root

```json
[
  { "name": "Main (index)", "path": "dist/assets/index-*.js", "limit": "180 KB" },
  { "name": "Vendor: React", "path": "dist/assets/vendor-react-*.js", "limit": "65 KB" },
  { "name": "Vendor: Maplibre", "path": "dist/assets/vendor-maplibre-*.js", "limit": "320 KB" },
  { "name": "Vendor: Recharts", "path": "dist/assets/vendor-recharts-*.js", "limit": "120 KB" },
  { "name": "Vendor: Sentry", "path": "dist/assets/vendor-sentry-*.js", "limit": "65 KB" },
  { "name": "Vendor: TanStack", "path": "dist/assets/vendor-tanstack-*.js", "limit": "55 KB" },
  { "name": "Vendor: Motion", "path": "dist/assets/vendor-motion-*.js", "limit": "120 KB" },
  { "name": "Vendor: shadcn", "path": "dist/assets/vendor-shadcn-*.js", "limit": "55 KB" },
  { "name": "Vendor: i18n", "path": "dist/assets/vendor-i18n-*.js", "limit": "20 KB" },
  { "name": "Vendor: misc", "path": "dist/assets/vendor-misc-*.js", "limit": "180 KB" },
  { "name": "Total JS (gzip)", "path": "dist/assets/*.js", "limit": "850 KB" }
]
```

Limits sind 20% über Current-Baseline — Regressions-Schutz ohne aktive Bundle-Größen-Reduktion.

### 4. `package.json` scripts

```json
{
  "scripts": {
    "size": "size-limit",
    "size:why": "size-limit --why",
    "analyze": "cross-env ANALYZE=true vite build"
  }
}
```

### 5. AGENTS.md-Notiz

Unter "Testing instructions" / "Dev-Workflow" eine Zeile:
> Bundle-Visualizer: `pnpm --filter @wirtschaft/webapp analyze` → `dist/stats.html`. Size-Gates: `pnpm --filter @wirtschaft/webapp size`.

## Acceptance

- [x] `pnpm --filter @wirtschaft/webapp analyze` produziert `dist/stats.html` (Treemap mit gzip + brotli Spalten)
- [x] `pnpm --filter @wirtschaft/webapp build` läuft OHNE Visualizer-Output (default, weil NODE_ENV !== production)
- [x] `pnpm --filter @wirtschaft/webapp size` läuft mit Build und reportet alle 11 Budgets
- [x] Alle aktuellen Vendor-Chunks UNTER ihren Limits (Baseline-Pass)
- [x] `pnpm lint` 0/0/0 + `pnpm typecheck` grün (keine TS-Issues, da nur build-time)
- [x] `dist/stats.html` ist im `.gitignore` (nicht einchecken)

## Out-of-Scope

- Bundle-Splitting-Optimierungen (z.B. lazy-loaded Routes) — separates Item
- CI-Wire-up — wartet auf #D.1 PAT
- Per-Route size-tracking — kann folgen wenn size-limit stabil läuft
