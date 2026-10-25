import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { imagetools } from 'vite-imagetools';
import { VitePWA } from 'vite-plugin-pwa';
import { visualizer } from 'rollup-plugin-visualizer';
import path from 'node:path';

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
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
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
          if (!id.includes('node_modules')) return undefined;
          // W13-5: Reihenfolge wichtig — spezifischere Patterns zuerst,
          // damit z.B. 'react-i18next' nicht in 'vendor-react' landet
          // und einen Cycle mit react-dom erzeugt.
          if (id.includes('maplibre-gl')) return 'vendor-maplibre';
          if (id.includes('recharts')) return 'vendor-recharts';
          if (id.includes('@sentry')) return 'vendor-sentry';
          if (id.includes('@dnd-kit')) return 'vendor-dndkit';
          if (id.includes('@tanstack')) return 'vendor-tanstack';
          if (id.includes('motion')) return 'vendor-motion';
          if (id.includes('i18next') || id.includes('react-i18next')) return 'vendor-i18n';
          if (id.includes('react-helmet-async') || id.includes('helmet-async')) return 'vendor-helmet';
          if (id.includes('@radix-ui') || id.includes('sonner') || id.includes('next-themes') || id.includes('clsx') || id.includes('tailwind-merge') || id.includes('class-variance')) {
            return 'vendor-shadcn';
          }
          // React-Kern/-DOM/-Router als letztes (fängt alles übrige react-* ab)
          if (id.includes('react-dom') || id.includes('react-router') || id.includes('/react/')) {
            return 'vendor-react';
          }
          return 'vendor-misc';
        },
      },
    },
  },
});
