import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { imagetools } from 'vite-imagetools';
import path from 'node:path';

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
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor chunks (split for better caching)
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-tanstack': ['@tanstack/react-query'],
          'vendor-motion': ['motion'],
          'vendor-shadcn': ['@radix-ui/react-slot', 'class-variance-authority', 'clsx', 'tailwind-merge', 'sonner', 'next-themes'],
          // i18n
          'vendor-i18n': ['i18next', 'react-i18next', 'i18next-browser-languagedetector'],
        },
      },
    },
  },
});
