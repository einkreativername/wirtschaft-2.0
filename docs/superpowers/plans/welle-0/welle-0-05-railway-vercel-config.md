# Welle 0 Plan 05: Railway + Vercel Deployment-Config

> **Status:** Draft
> **Repo:** wirtschaft-server, wirtschaft-webapp
> **Geschätzter Aufwand:** 1 Stunde

## Goal

Config-Files für Railway (Server) und Vercel (Webapp) sind bereit, sodass Deployments ohne weitere manuelle Konfiguration laufen.

## Task 1: wirtschaft-server Railway-Config

**Files:**
- Create: `Dockerfile` (Multi-Stage-Build)
- Create: `railway.json` (Railway-Service-Config)
- Create: `nixpacks.toml` (Alternative zu Dockerfile, falls gewünscht)
- Create: `start.sh` (Production-Start-Script mit Migrations)

**File:** `Dockerfile`

```dockerfile
# ── Stage 1: Dependencies + Build ──────────────────────────────
FROM node:22-alpine AS builder
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
RUN npm ci

# Copy source
COPY src/ ./src/
COPY drizzle.config.ts ./
COPY migrations/ ./migrations/

# Build
RUN npm run build

# ── Stage 2: Production ───────────────────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001

# Copy built artifacts
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/migrations ./migrations
COPY --from=builder /app/drizzle.config.ts ./drizzle.config.ts

# Health-Check
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -q --spider http://localhost:3001/health || exit 1

EXPOSE 3001

CMD ["./start.sh"]
```

**File:** `railway.json`

```json
{
  "$schema": "https://railway.com/railway.schema.json",
  "build": {
    "builder": "DOCKERFILE",
    "dockerfilePath": "Dockerfile"
  },
  "deploy": {
    "startCommand": "./start.sh",
    "healthcheckPath": "/health",
    "healthcheckTimeout": 30,
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 3
  }
}
```

**File:** `start.sh`

```bash
#!/usr/bin/env bash
# start.sh — Production-Start-Script für wirtschaft-server

set -euo pipefail

echo "── wirtschaft-server start ──"
echo "  NODE_ENV:  $NODE_ENV"
echo "  PORT:      ${PORT:-3001}"
echo "  DATABASE:  ${DATABASE_URL:0:30}..."

# 1. Migrations laufen
echo
echo "── Running migrations ──"
npm run db:push

# 2. Workers starten (im Hintergrund)
echo
echo "── Starting workers ──"
npm run workers &
WORKERS_PID=$!

# 3. Trap für Graceful-Shutdown
trap "kill -TERM $WORKERS_PID 2>/dev/null; exit 0" SIGTERM SIGINT

# 4. HTTP-Server starten
echo
echo "── Starting HTTP server ──"
exec node dist/index.js
```

## Task 2: wirtschaft-webapp Vercel-Config

**Files:**
- Create: `vercel.json` (Vercel-Config)
- Create: `.vercelignore` (Ignore-File)
- Create: `vite.config.ts` (Production-Build-Optimierungen)

**File:** `vercel.json`

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "installCommand": "npm install",
  "devCommand": "npm run dev",
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" }
      ]
    },
    {
      "source": "/assets/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    }
  ]
}
```

**File:** `.vercelignore`

```
node_modules
dist
.env
.env.local
.env.production
.DS_Store
*.log
coverage
.vitest-cache
tests
playwright-report
test-results
docs
```

**File:** `vite.config.ts`

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'WIRtschaft — Regionale Direktvermarktung',
        short_name: 'WIRtschaft',
        description: 'Regionale Produkte direkt vom Erzeuger',
        theme_color: '#347356',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }
        ]
      },
      workbox: {
        runtimeCaching: [
          {
            urlPattern: /^https?:\/\/api\..*/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              expiration: { maxEntries: 100, maxAgeSeconds: 5 * 60 }
            }
          },
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'images-cache',
              expiration: { maxEntries: 200, maxAgeSeconds: 30 * 24 * 60 * 60 }
            }
          }
        ]
      }
    })
  ],
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'tanstack-vendor': ['@tanstack/react-query', '@tanstack/react-router'],
          'map-vendor': ['maplibre-gl', 'supercluster']
        }
      }
    }
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      }
    }
  }
});
```

## Verification Checklist

- [ ] wirtschaft-server/Dockerfile baut erfolgreich: `docker build -t wirtschaft-server .`
- [ ] wirtschaft-server/railway.json ist valides JSON
- [ ] wirtschaft-server/start.sh ist executable: `chmod +x start.sh`
- [ ] wirtschaft-webapp/vercel.json ist valides JSON
- [ ] wirtschaft-webapp/vite.config.ts kompiliert: `npm run build`
- [ ] Beide Repos können deployt werden (manueller Test nach Domain-Setup)

**Commits:**
- `chore(deploy): add Railway Dockerfile + config`
- `chore(deploy): add Vercel config + vite build optimizations`
