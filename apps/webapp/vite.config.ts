import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { imagetools } from 'vite-imagetools';
import { VitePWA } from 'vite-plugin-pwa';
import { visualizer } from 'rollup-plugin-visualizer';
import path from 'node:path';

/** Paketname aus dem letzten node_modules-Segment. pnpm legt Peer-Namen
 * (`react-dom@…`) in den Ordnerpfad — Substring-Checks würden sonst
 * react-router fälschlich in den React-Chunk ziehen. */
function vendorPackageName(id: string): string | null {
  const marker = 'node_modules/';
  const idx = id.lastIndexOf(marker);
  if (idx < 0) return null;
  const rest = id.slice(idx + marker.length);
  if (rest.startsWith('@')) {
    const [scope, name] = rest.split('/');
    if (!scope || !name) return null;
    return `${scope}/${name}`;
  }
  return rest.split('/')[0] ?? null;
}

// Welle 11 #11-D.4: Bundle-Visualizer nur in Production-Builds (oder wenn ANALYZE=true)
// erzeugt dist/stats.html als interaktive Treemap mit gzip + brotli Spalten.
const shouldVisualize =
  process.env.NODE_ENV === 'production' || process.env.ANALYZE === 'true';

export default defineConfig({
  plugins: [
    react(),
    imagetools({
      // Default formats: AVIF first (smallest), then WebP, fallback to original
      defaultDirectives: (url) => {
        if (url.searchParams.has('w') || url.searchParams.has('width')) {
          // Responsive widths: AVIF + WebP
          return new URLSearchParams({
            format: 'avif;webp',
            as: 'picture',
          });
        }
        return new URLSearchParams();
      },
    }),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon-dorflife.svg',
        'favicon-wirtschaft.svg',
        'robots.txt',
      ],
      manifest: {
        name: 'WIRtschaft — Digital Dorflife',
        short_name: 'WIRtschaft',
        description: 'Regionale Produkte. Direkt vom Erzeuger. Das Betriebssystem für krisenfeste Regionen.',
        theme_color: '#347356',
        background_color: '#fafaf7',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        lang: 'de',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Cache Google Fonts CSS + Material Symbols for fast repeat visits
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webp,avif}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-css',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-files',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: {
        enabled: false, // Service-Worker nur in Production
      },
    }),
    // Welle 11 #11-D.4: Bundle-Visualizer (Treemap mit gzip + brotli Spalten)
    // Aktiv in Production-Builds oder wenn ANALYZE=true gesetzt ist.
    ...(shouldVisualize
      ? [
          visualizer({
            filename: 'dist/stats.html',
            gzipSize: true,
            brotliSize: true,
            template: 'treemap',
          }),
        ]
      : []),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@wirtschaft/shared': path.resolve(__dirname, '../../packages/shared/src/index.ts'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      // Same-Origin `VITE_API_BASE=/api`: Prefix abstreifen, wie ein nginx
      // `location /api/ { proxy_pass http://api/; }`. X-Forwarded-Prefix setzt
      // den Refresh-Cookie auf Path=/api/auth, sonst gilt Path=/auth und der
      // Browser schickt das Cookie nicht an /api/auth/*.
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        ws: true,
        rewrite: (p) => p.replace(/^\/api(?=\/|$)/, '') || '/',
        headers: {
          'X-Forwarded-Prefix': '/api',
        },
      },
    },
  },
  optimizeDeps: {
    // maplibre-gl ships its own internal Web Worker (new Worker(new URL(...)))
    // for tile parsing. Vite's esbuild dep pre-bundle flattens the package into
    // a single chunk and drops that worker file, so it 404s and the map never
    // renders any tiles. Excluding it makes Vite serve the package's own ESM
    // files unbundled, which correctly preserves the worker split.
    exclude: ['maplibre-gl'],
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    cssCodeSplit: true,
    chunkSizeWarningLimit: 600, // maplibre-gl is large by nature
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          const pkg = vendorPackageName(id);
          if (!pkg) return undefined;
          // Worker und Shared bleiben beim Worker-Bundle. Sonst zieht manualChunks
          // sie in vendor-maplibre und der Worker lädt /assets/maplibre-gl-worker.mjs → 404.
          if (pkg === 'maplibre-gl') {
            if (id.includes('maplibre-gl-worker') || id.includes('maplibre-gl-shared')) return undefined;
            return 'vendor-maplibre';
          }
          if (pkg === 'recharts') return 'vendor-recharts';
          if (pkg.startsWith('@sentry/')) return 'vendor-sentry';
          if (pkg.startsWith('@dnd-kit/')) return 'vendor-dndkit';
          if (pkg.startsWith('@tanstack/')) return 'vendor-tanstack';
          if (pkg === 'motion' || pkg === 'framer-motion' || pkg === 'motion-dom' || pkg === 'motion-utils') {
            return 'vendor-motion';
          }
          if (pkg === 'i18next' || pkg === 'react-i18next' || pkg === 'i18next-browser-languagedetector') {
            return 'vendor-i18n';
          }
          if (pkg === 'react-helmet-async') return 'vendor-helmet';
          if (
            pkg.startsWith('@radix-ui/') ||
            pkg === 'sonner' ||
            pkg === 'next-themes' ||
            pkg === 'clsx' ||
            pkg === 'tailwind-merge' ||
            pkg === 'class-variance-authority'
          ) {
            return 'vendor-shadcn';
          }
          // Router nicht in den React-Chunk: er importiert Module aus vendor-misc
          // und schließt sonst den Zyklus vendor-misc ↔ vendor-react.
          if (pkg === 'react-router' || pkg === 'react-router-dom' || pkg === '@remix-run/router') {
            return 'vendor-router';
          }
          // React-Laufzeit in EINEM Chunk. scheduler und use-sync-external-store
          // im selben Chunk wie react/react-dom, sonst ist useState beim
          // Auswerten eines anderen Vendor-Chunks noch undefined (weißer Bildschirm).
          if (
            pkg === 'react' ||
            pkg === 'react-dom' ||
            pkg === 'scheduler' ||
            pkg === 'use-sync-external-store'
          ) {
            return 'vendor-react';
          }
          return 'vendor-misc';
        },
      },
    },
  },
});
