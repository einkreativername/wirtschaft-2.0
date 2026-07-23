# Welle 4 Plan 01: Monorepo + Vite 5 + React 19 + TypeScript Foundation

> **Status:** ✅ DONE (MVP Phase 1, Commit `8c4e48a3`+) | **Repo:** wirtschaft-2.0 (Monorepo) | **Aufwand:** 1.5 Tage (historisch)
> **Spec:** `docs/superpowers/specs/2026-07-23--wirtschaft-2.0-mvp-ui-design.md` (Architektur/Stack-Section)
> **Plan-Refresh:** 2026-07-24 — alte Multi-Repo-Version (`*.old.md`) archiviert. Jetzt Monorepo-Architektur.

## Goal

Vite 5 + React 19 + TypeScript 5 strict im Monorepo (pnpm-Workspaces) als Fundament der Webapp. Foundation für Tailwind, shadcn/ui, TanStack Query, Material Symbols.

## Aktuelle Architektur (Ist-Stand)

```
wirtschaft-2.0/                          # Monorepo-Root (pnpm-Workspaces)
├── apps/
│   ├── webapp/                          # ← Vite 5 + React 19 + TS 5
│   │   ├── package.json                 # vite@5.4, react@19, react-router-dom@7
│   │   ├── vite.config.ts               # manualChunks (vendor-react/tanstack/motion/shadcn/i18n)
│   │   ├── tsconfig.json                # strict, ES2022, bundler-resolution
│   │   ├── tailwind.config.ts           # M3-Tokens via CSS-Vars
│   │   ├── index.html                   # Material Symbols Outlined + meta theme-color
│   │   └── src/
│   │       ├── main.tsx                 # StrictMode + QueryClient + AuthProvider
│   │       ├── App.tsx                  # Theme + Query + Auth + Router + AppShell
│   │       └── __tests__/App.test.tsx
│   ├── server/                          # Express 4 + Drizzle
│   └── ... (shared, docs, scripts)
├── packages/
│   └── shared/                          # Enums (USER_ROLES, ORDER_STATUS, ...)
├── pnpm-workspace.yaml
├── docker-compose.yml                   # Postgres 16 + Redis 7
└── .env.development
```

**Wichtige Änderung ggü. dem alten Plan:** Statt eigenes Repo `wirtschaft-webapp/` ist die Webapp jetzt Teil des Monorepos (`apps/webapp/`). Atomic Refactors zwischen Server + Webapp sind möglich, kein Cross-Repo-PR-Theater.

## Task 1: Monorepo-Skeleton ✅ DONE (Welle 0 Plan 01)

**Files (existierend):**
- `pnpm-workspace.yaml` (apps/*, packages/*)
- `package.json` (Root: pnpm@10, scripts `dev/build/test/lint/typecheck`)
- `tsconfig.base.json` (strict, ES2022, paths)
- `docker-compose.yml` (Postgres 16 + Redis 7 mit `maxmemory-policy noeviction`)
- `.env.development` (DATABASE_URL=192.168.1.154:5432, REDIS_URL, VITE_API_URL)

**Root package.json Scripts:**
```json
{
  "scripts": {
    "dev": "pnpm -r --parallel run dev",
    "build": "pnpm -r run build",
    "test": "pnpm -r run test",
    "lint": "pnpm -r run lint",
    "typecheck": "pnpm -r run typecheck",
    "db:migrate": "pnpm --filter @wirtschaft/server run db:migrate",
    "db:reset": "pnpm --filter @wirtschaft/server run db:reset"
  }
}
```

**Issue-Reference:** welle-0-01 (DONE)

## Task 2: Vite 5 + React 19 + TypeScript ✅ DONE (MVP Phase 1, Commit `8c4e48a3`)

**Files (existierend in `apps/webapp/`):**
- `package.json` (vite@5.4.11, react@19, react-dom@19, @vitejs/plugin-react@4)
- `vite.config.ts` (manualChunks-Config, optimizeDeps, env-handling)
- `tsconfig.json` (strict, ES2022, jsx: react-jsx, paths: @/* → src/*)
- `tsconfig.node.json` (für vite.config.ts)
- `index.html` (lang=de, theme-color, Material Symbols Outlined, noscript-Fallback)
- `src/main.tsx` (StrictMode, initSentry in Prod, ErrorBoundary wrap)
- `src/App.tsx` (ThemeProvider > QueryClientProvider > AuthProvider > RouterProvider > AppShell)

**apps/webapp/package.json (Ist-Stand):**
```json
{
  "name": "@wirtschaft/webapp",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "lint": "eslint . --max-warnings=0",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@radix-ui/react-slot": "...",
    "@sentry/react": "...",
    "@tanstack/react-query": "^5",
    "class-variance-authority": "...",
    "clsx": "...",
    "i18next": "...",
    "maplibre-gl": "^6",
    "motion": "^12",
    "next-themes": "...",
    "react": "^19",
    "react-dom": "^19",
    "react-i18next": "...",
    "react-router-dom": "^7",
    "sonner": "...",
    "tailwind-merge": "...",
    "tailwindcss-animate": "...",
    "zod": "..."
  }
}
```

**vite.config.ts (Ist-Stand, gekürzt):**
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-tanstack': ['@tanstack/react-query'],
          'vendor-motion': ['motion'],
          'vendor-shadcn': ['@radix-ui/react-slot', 'class-variance-authority'],
          'vendor-i18n': ['i18next', 'react-i18next'],
        },
      },
    },
  },
  server: { port: 5173, proxy: { '/api': 'http://localhost:3000' } },
});
```

**Bundle-Size (Production, gzipped):**
- Initial JS (Landing/SignIn): ~95KB (78KB app + 17KB vendor-chunks)
- Initial CSS: 14KB
- /discover mit MapLibre: +247KB (lazy-loaded)

## Task 3: shadcn/ui-Primitives (manually copied) ✅ DONE (MVP Phase 1, Commit `d05a0eb0`)

**Files (existierend in `apps/webapp/src/components/ui/`):**
- `button.tsx` (cva, variants: default/destructive/outline/secondary/ghost/link, sizes: default/sm/lg/icon)
- `card.tsx` (Card, CardHeader, CardTitle, CardContent, CardFooter)
- `input.tsx` (forwardedRef, focus-visible ring)
- `label.tsx` (Radix-Primitive)
- `badge.tsx` (variants: default/secondary/destructive/outline)
- `skeleton.tsx` (animate-pulse)
- `sonner.tsx` (Toaster-Mount)
- `index.ts` (Barrel-Export)
- `__tests__/ui.test.tsx` (3 Tests, axe-core grün)

**Design-Tokenization ✅ DONE (Commit `361ada58`):**
- `src/theme/tokens.json` (38 Tokens: Light + Dark + Forest + Emerald, je Hex+HSL+role+CSS-Var-Name)
- `src/components/registry.ts` (17 Komponenten-Manifest: Pfad, Variants, Sizes, Props)
- `src/theme/tokens.css` + `forest.css` + `emerald.css` (GENERATED FROM tokens.json)
- `scripts/sync-tokens.mjs` (Drift-Detection: `pnpm sync:tokens`)
- `DESIGN.md` (215 Zeilen, Token-Convention für Contributor)

**Storybook-light (DONE, Commit `361ada58`):**
- `src/stories/Button.stories.tsx`, `Badge.stories.tsx`, `Card.stories.tsx`, `Input.stories.tsx`
- `src/stories/storybook.d.ts` (ambient type, kein echtes Storybook installiert)
- `src/components/registry.ts` ist das eigentliche "Manifest"

## Task 4: Tailwind v3 + M3-Token-System ✅ DONE (Commit `8c4e48a3`)

**Files (existierend):**
- `tailwind.config.ts` (content: ['./index.html', './src/**/*.{ts,tsx}'], extends theme mit M3-Tokens via `rgb(var(--token) / <alpha-value>)`)
- `postcss.config.js` (tailwindcss + autoprefixer)
- `src/theme/tokens.css` (`:root` und `.dark` mit --color-primary etc.)
- `src/theme/forest.css` (`[data-brand='forest']` Override)
- `src/theme/emerald.css` (`[data-brand='emerald']` Override)
- `src/theme/index.css` (entry: @tailwind base/components/utilities + @layer base)

**Brand-Toggle via `data-brand` auf `<html>`:**
- Default: forest (#347356)
- A/B-Test: emerald (#059669)

**Theme-Toggle via next-themes:**
- `localStorage` `wirtschaft-theme` (light/dark/system)
- Default: system

## Definition of Done (alle DONE ✅)

- [x] Monorepo mit pnpm-Workspaces (apps/*, packages/*)
- [x] Vite 5 + React 19 + TypeScript 5 strict
- [x] Tailwind v3 + M3-Token-System (light + dark + 2 brands)
- [x] shadcn/ui Primitives (7 Komponenten, manually copied)
- [x] Design-Tokenization (tokens.json + registry + sync-script)
- [x] manualChunks (vendor-react/tanstack/motion/shadcn/i18n)
- [x] Bundle: 78KB gzipped initial, 95KB mit vendor-chunks
- [x] 188 Tests total (server 150, webapp 38), alle Quality-Gates grün
- [x] axe-core A11y-Tests grün auf Landing + SignIn + SignUp
- [x] Storybook-light (stories/*.stories.tsx) + Komponenten-Registry

## Backlog-Reference

- `docs/superpowers/issues/backlog-addendum.md` Welle 4:
  - #4.1 ✅ CookieConsent (DSGVO) — DONE
  - #4.2 ✅ BetaBanner (env-toggleable) — DONE
  - #4.3 vite-imagetools (AVIF/WebP) — **TODO** (eigenständiger Plan, nach Welle 5 Revenue)
  - #4.4 vite-imagetools config + sample image — TODO
  - #4.5-4.7 Push-Notifications — **TODO** (Plan 4-05)
