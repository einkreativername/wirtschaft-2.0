import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initSentry } from './lib/sentry.js';
import { initPlausible } from './lib/plausible.js';
import { registerPushServiceWorker } from './lib/push.js';
import { initBrandFavicon } from './lib/brand-favicon.js';
import './theme/index.css';

// Init before render
initSentry();
initPlausible();
initBrandFavicon();

// Web-Push Service Worker (production only — avoids SW noise in vitest/dev HMR)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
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
