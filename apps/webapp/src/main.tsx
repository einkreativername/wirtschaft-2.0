import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initPlausible } from './lib/plausible.js';
import { isVapidPublicKeyConfigured, registerPushServiceWorker } from './lib/push.js';
import { initBrandFavicon } from './lib/brand-favicon.js';
import { initBrandMeta } from './lib/brand-meta.js';
import './theme/index.css';

// Init before render
initPlausible();
initBrandFavicon();
initBrandMeta();

// Sentry is heavy (~90KB gzipped) and only needed for error capture —
// lazy-load asynchronously so it doesn't block the initial render.
void import('./lib/sentry.js').then(({ initSentry }) => initSentry());

// Web-Push Service Worker (production only — avoids SW noise in vitest/dev HMR)
if (import.meta.env.PROD && isVapidPublicKeyConfigured() && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void registerPushServiceWorker();
  });
}

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Root element not found');

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
