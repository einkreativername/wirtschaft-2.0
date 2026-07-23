# Welle 4 Plan 01: Vite + React 19 + TypeScript + PWA-Setup

> **Status:** Draft | **Repo:** wirtschaft-webapp | **Aufwand:** 1 Tag
> **Spec:** `docs/superpowers/specs/welle-4/README.md`

## Goal

Vite-Projekt aufgesetzt mit React 19, TypeScript, PWA-Konfiguration, Manifest, Icons, Service-Worker-Setup.

## Architecture

Single-Page-App:
- Vite 5 als Build-Tool (dev: Vite-Dev-Server, prod: statische Files)
- React 19 (Server-Components optional, hier CSR)
- PWA via `vite-plugin-pwa` (Workbox-Service-Worker)
- TypeScript 5 strict
- **Image-Optimization** via `vite-imagetools` (analog zu Next.js `next/image` — siehe Task 6)

## Task 1: Vite + React 19 Setup

**Files:**
- Create: `package.json`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `index.html`
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `src/__tests__/App.test.tsx`
- Create: `public/manifest.json`

**package.json (Skizze):**
```json
{
  "name": "wirtschaft-webapp",
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "lint": "eslint . --max-warnings=0",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test"
  },
  "dependencies": {
    "react": "^19",
    "react-dom": "^19",
    "@tanstack/react-query": "^5",
    "react-router-dom": "^6",
    "zustand": "^5",
    "react-hook-form": "^7",
    "@hookform/resolvers": "^5",
    "zod": "^3.25",
    "i18next": "^23",
    "react-i18next": "^15",
    "socket.io-client": "^4",
    "lucide-react": "latest",
    "@radix-ui/react-dialog": "latest",
    "@radix-ui/react-dropdown-menu": "latest",
    "@radix-ui/react-toast": "latest"
  },
  "devDependencies": {
    "@types/react": "^18",
    "@types/react-dom": "^18",
    "@vitejs/plugin-react": "^4",
    "typescript": "^5",
    "vite": "^5",
    "vite-plugin-pwa": "^0.20",
    "vite-imagetools": "^7",            // Image-Optimization (analog next/image)
    "vitest": "^2",
    "@testing-library/react": "^16",
    "@testing-library/jest-dom": "^6",
    "@testing-library/user-event": "^14",
    "tailwindcss": "^3.4",
    "autoprefixer": "^10",
    "postcss": "^8",
    "eslint": "^8",
    "playwright": "^1.54"
  }
}
```

**vite.config.ts (Skizze — in Welle 0 Plan 05 schon definiert):**
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: { /* siehe Welle 0 Plan 05 */ },
      workbox: { /* runtime caching */ }
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: { target: 'es2022', sourcemap: false },
  server: { port: 5173, proxy: { '/api': 'http://localhost:3001' } },
});
```

**tsconfig.json:**
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noImplicitAny": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["src", "tests"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

**index.html:**
```html
<!doctype html>
<html lang="de">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/icons/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#347356" />
    <meta name="description" content="Regionale Produkte direkt vom Erzeuger" />
    <link rel="manifest" href="/manifest.json" />
    <title>WIRtschaft</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

**src/main.tsx:**
```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Root element not found');

createRoot(rootEl).render(<StrictMode><App /></StrictMode>);
```

**src/App.tsx (Minimal):**
```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';
import { i18n } from './lib/i18n';
import { RouterProvider } from 'react-router-dom';
import { router } from './router';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 5 * 60 * 1000 },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <RouterProvider router={router} />
      </I18nextProvider>
    </QueryClientProvider>
  );
}
```

**Tests:**
- `src/__tests__/App.test.tsx`:
  - Renders without crashing
  - Has router outlet

## Task 2: PWA-Setup

**Files:**
- Create: `public/manifest.json` (siehe Welle 0 Plan 05)
- Create: `public/icons/icon-192.png` (brauchen wir PNG-Files)
- Create: `public/icons/icon-512.png`
- Create: `public/offline.html` (Offline-Fallback)

**public/offline.html:**
```html
<!doctype html>
<html lang="de">
  <head>
    <title>Offline — WIRtschaft</title>
    <style>
      body { font-family: system-ui; padding: 2rem; text-align: center; }
      h1 { color: #347356; }
    </style>
  </head>
  <body>
    <h1>Du bist offline</h1>
    <p>WIRtschaft benötigt eine Internetverbindung, um die aktuellen Produkte anzuzeigen.</p>
    <p><a href="/">Erneut versuchen</a></p>
  </body>
</html>
```

## Task 3: Tailwind-Setup

**Files:**
- Create: `tailwind.config.js`
- Create: `postcss.config.js`
- Create: `src/styles/globals.css`

**tailwind.config.js:**
```javascript
const lightTokens = require('./src/styles/tokens-light.json');
const darkTokens = require('./src/styles/tokens-dark.json');

module.exports = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: 'rgb(var(--color-primary) / <alpha-value>)',
        'primary-fg': 'rgb(var(--color-primary-fg) / <alpha-value>)',
        // ... weitere aus tokens-light.json
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'sans-serif'],
        brand: ['var(--font-jakarta)', 'sans-serif'],
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
```

**src/styles/globals.css:**
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --color-primary: 52 115 86;  /* #347356 */
    --color-primary-fg: 255 255 255;
    /* ... */
  }
  .dark {
    --color-primary: 70 145 110;
    --color-primary-fg: 0 0 0;
  }
}
```

## Task 4: Playwright-Setup (E2E)

**Files:**
- Create: `playwright.config.ts`
- Create: `tests/e2e/smoke.spec.ts`

**playwright.config.ts:**
```typescript
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  webServer: {
    command: 'npm run dev',
    port: 5173,
    reuseExistingServer: !process.env.CI,
  },
  use: { baseURL: 'http://localhost:5173' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
  ],
});
```

**tests/e2e/smoke.spec.ts:**
```typescript
import { test, expect } from '@playwright/test';

test('homepage loads', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('text=WIRtschaft')).toBeVisible();
});
```

## Task 5: Image-Optimization (vite-imagetools)

**Motivation:** 1.0 nutzt `next/image` für Auto-Optimization (srcSet, Lazy-Loading, AVIF/WebP). 2.0 mit Vite braucht äquivalent.

**Files:**
- Create: `src/components/ui/OptimizedImage.tsx`
- Create: `src/components/ui/__tests__/OptimizedImage.test.tsx`
- Modify: `vite.config.ts` (Plugin-Config)

**vite.config.ts (Erweiterung):**
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { imagetools } from 'vite-imagetools';
import path from 'node:path';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({ /* ... */ }),
    imagetools({
      defaultDirectives: (url) => {
        // Auto-generate srcSet for responsive images
        if (url.searchParams.has('w')) return {};
        return {
          format: 'avif', // AVIF first, WebP fallback
          w: '640;828;1080;1200;1920;2048;3840',
          as: 'picture',
        };
      },
    }),
  ],
  // ... rest of config
});
```

**OptimizedImage.tsx (Skizze — wie next/image für Vite):**
```typescript
import { useState, ImgHTMLAttributes } from 'react';

interface OptimizedImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  priority?: boolean; // Skip lazy-loading
  sizes?: string;
}

/**
 * Vite-äquivalent zu next/image.
 * Erwartet srcSet-URLs via vite-imagetools (?w=640 640w, ?w=828 828w, ...)
 */
export function OptimizedImage({ src, alt, width, height, priority = false, sizes = '100vw', ...props }: OptimizedImageProps) {
  const [loaded, setLoaded] = useState(false);
  return (
    <picture>
      <source type="image/avif" srcSet={`${src}?format=avif&w=640 640w, ${src}?format=avif&w=828 828w, ${src}?format=avif&w=1080 1080w`} sizes={sizes} />
      <source type="image/webp" srcSet={`${src}?format=webp&w=640 640w, ${src}?format=webp&w=828 828w, ${src}?format=webp&w=1080 1080w`} sizes={sizes} />
      <img
        src={`${src}?w=640`}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={`transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        {...props}
      />
    </picture>
  );
}
```

**Tests:**
- Renders picture with avif + webp + fallback
- Lazy-loads when priority=false
- Eager-loads when priority=true
- onLoad triggers fade-in
- srcSet URLs korrekt formatiert

## Definition of Done

- [ ] `npm run dev` startet Vite-Dev-Server auf :5173
- [ ] `npm run build` baut Production-Bundle
- [ ] PWA-Install-Prompt funktioniert in Chrome
- [ ] Service-Worker registriert in Production-Build
- [ ] **Image-Optimization** via vite-imagetools funktioniert (AVIF/WebP srcSet)
- [ ] `OptimizedImage`-Component in mind. 2 Pages verwendet (Landing + Product-Browser)
- [ ] `npm test` PASSED (Smoke-Test + Image-Tests)
- [ ] `npm run lint` PASSED
- [ ] `npm run typecheck` PASSED
- [ ] All Quality-Gates PASSED
