import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initBrandMeta } from '../brand-meta';

describe('brand-meta', () => {
  beforeEach(() => {
    // Reset DOM head to a clean state
    document.head.innerHTML = '<title></title>';
    document.documentElement.removeAttribute('data-brand');
  });

  afterEach(() => {
    document.documentElement.removeAttribute('data-brand');
  });

  it('applies default forest meta on initial load when no data-brand set', () => {
    initBrandMeta();
    expect(document.title).toContain('WIRtschaft');
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toContain('WIRtschaft');
    expect(document.querySelector('meta[property="og:site_name"]')?.getAttribute('content')).toBe('WIRtschaft');
  });

  it('applies dorflife meta when data-brand is dorflife', () => {
    document.documentElement.setAttribute('data-brand', 'dorflife');
    initBrandMeta();
    expect(document.title).toContain('Digital Dorflife');
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toContain('Digital Dorflife');
    expect(document.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe('/og/dorflife-og-1200x630.jpg');
    expect(document.querySelector('meta[property="og:site_name"]')?.getAttribute('content')).toBe('Digital Dorflife');
  });

  it('applies emerald meta when data-brand is emerald', () => {
    document.documentElement.setAttribute('data-brand', 'emerald');
    initBrandMeta();
    expect(document.title).toContain('Nachhaltig');
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toContain('Nachhaltig');
  });

  it('updates meta tags reactively when data-brand changes', async () => {
    initBrandMeta();
    expect(document.title).toContain('WIRtschaft');

    document.documentElement.setAttribute('data-brand', 'dorflife');
    // MutationObserver is async (microtask)
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(document.title).toContain('Digital Dorflife');
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toContain('Digital Dorflife');
  });

  it('updates description when brand changes', async () => {
    initBrandMeta();
    const initialDesc = document.querySelector('meta[property="og:description"]')?.getAttribute('content');
    expect(initialDesc).toContain('WIRtschaft');

    document.documentElement.setAttribute('data-brand', 'dorflife');
    await new Promise((resolve) => setTimeout(resolve, 0));

    const newDesc = document.querySelector('meta[property="og:description"]')?.getAttribute('content');
    expect(newDesc).toContain('Digital Dorflife');
    expect(newDesc).not.toBe(initialDesc);
  });

  it('falls back to forest for unknown brands', () => {
    document.documentElement.setAttribute('data-brand', 'unknown-brand');
    initBrandMeta();
    expect(document.title).toContain('WIRtschaft');
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toContain('WIRtschaft');
  });

  it('updates twitter:title and twitter:image in sync with og', async () => {
    initBrandMeta();
    document.documentElement.setAttribute('data-brand', 'dorflife');
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(document.querySelector('meta[name="twitter:title"]')?.getAttribute('content')).toContain('Digital Dorflife');
    expect(document.querySelector('meta[name="twitter:image"]')?.getAttribute('content')).toBe('/og/dorflife-og-1200x630.jpg');
  });
});
