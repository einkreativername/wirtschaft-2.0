/**
 * Brand-aware Favicon: tauscht das Favicon aus, wenn `data-brand` wechselt.
 *
 *   forest  → /vite.svg (default, von Vite)
 *   emerald → /vite.svg
 *   dorflife → /favicon-dorflife.svg (Pixel-Art Heart-Shape)
 *
 * Hört auf data-brand-Änderungen via MutationObserver.
 */

const FAVICON_MAP: Record<string, string> = {
  forest: '/vite.svg',
  emerald: '/vite.svg',
  dorflife: '/favicon-dorflife.svg',
};

function applyFavicon(brand: string) {
  const href = FAVICON_MAP[brand] ?? FAVICON_MAP.forest;
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  if (link.getAttribute('href') !== href) {
    link.setAttribute('href', href);
  }
}

export function initBrandFavicon() {
  if (typeof document === 'undefined') return;
  const brand = document.documentElement.getAttribute('data-brand') ?? 'forest';
  applyFavicon(brand);
  const obs = new MutationObserver(() => {
    const next = document.documentElement.getAttribute('data-brand') ?? 'forest';
    applyFavicon(next);
  });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-brand'] });
}
