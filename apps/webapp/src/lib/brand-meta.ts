/**
 * Brand-aware OpenGraph / Twitter Card Meta.
 *
 *   forest   → WIRtschaft classic (Regionale Produkte)
 *   emerald  → WIRtschaft nachhaltig (nachhaltige Erzeuger)
 *   dorflife → Digital Dorflife (Betriebssystem für krisenfeste Regionen)
 *
 * Hört auf data-brand-Änderungen via MutationObserver (gleicher Pattern wie brand-favicon.ts).
 * Initial-Load: liest das aktuelle data-brand-Attribut und setzt die Meta-Tags einmalig.
 */

export type Brand = 'forest' | 'emerald' | 'dorflife';

interface BrandMeta {
  title: string;
  description: string;
  ogImage: string;
  siteName: string;
  themeColor: string;
}

const BRAND_META: Record<Brand, BrandMeta> = {
  forest: {
    title: 'WIRtschaft — Regionale Produkte. Direkt vom Erzeuger.',
    description:
      'WIRtschaft verbindet lokale Produzenten mit Verbrauchern und Kommunen im Umkreis von 50 km. Frisch, transparent, fair.',
    ogImage: '/og-image.png',
    siteName: 'WIRtschaft',
    themeColor: '#347356',
  },
  emerald: {
    title: 'WIRtschaft — Nachhaltig. Regional. Fair.',
    description:
      'Bio-zertifizierte Erzeuger, regenerative Landwirtschaft und 0-Lieferketten-Verschwendung. Direkt vom Hof in deinen Korb.',
    ogImage: '/og-image.png',
    siteName: 'WIRtschaft',
    themeColor: '#0f766e',
  },
  dorflife: {
    title: 'Digital Dorflife — Das Betriebssystem für krisenfeste Regionen.',
    description:
      'Vier Schichten, sieben Agenten, ein gemeinsames Ziel: regionale Wertschöpfung, die Versorgung sichert und Gemeinschaft stärkt.',
    ogImage: '/og/dorflife-og-1200x630.jpg',
    siteName: 'Digital Dorflife',
    themeColor: '#0f1f17',
  },
};

function isBrand(value: string | null | undefined): value is Brand {
  return value === 'forest' || value === 'emerald' || value === 'dorflife';
}

function applyMeta(brandInput: string | null) {
  if (typeof document === 'undefined') return;
  const brand: Brand = isBrand(brandInput) ? brandInput : 'forest';
  const meta = BRAND_META[brand];

  // Title
  document.title = meta.title;

  // Description
  setMeta('name', 'description', meta.description);
  setMeta('property', 'og:title', meta.title);
  setMeta('property', 'og:description', meta.description);
  setMeta('property', 'og:image', meta.ogImage);
  setMeta('property', 'og:site_name', meta.siteName);
  setMeta('name', 'twitter:title', meta.title);
  setMeta('name', 'twitter:description', meta.description);
  setMeta('name', 'twitter:image', meta.ogImage);

  // theme-color (light + dark)
  setMeta('name', 'theme-color', meta.themeColor);
}

function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  if (el.getAttribute('content') !== value) {
    el.setAttribute('content', value);
  }
}

export function initBrandMeta() {
  if (typeof document === 'undefined') return;
  const initial = document.documentElement.getAttribute('data-brand');
  applyMeta(initial);

  const obs = new MutationObserver(() => {
    const next = document.documentElement.getAttribute('data-brand');
    applyMeta(next);
  });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-brand'] });
}
