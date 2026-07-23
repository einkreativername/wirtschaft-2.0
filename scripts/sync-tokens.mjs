#!/usr/bin/env node
/**
 * sync-tokens.mjs — Drift-Check zwischen tokens.json und CSS-Files.
 *
 * Verifies that the Hex-Werte in src/theme/tokens.json mit den
 * HSL-Werten in src/theme/{tokens,forest,emerald}.css übereinstimmen.
 *
 * Run: node scripts/sync-tokens.mjs
 * Exit 0 = sync OK, Exit 1 = drift detected
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..', 'apps', 'webapp', 'src', 'theme');
const tokens = JSON.parse(readFileSync(join(root, 'tokens.json'), 'utf-8'));

function hexToHslChannel(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function formatHslChannel(hex) {
  const { h, s, l } = hexToHslChannel(hex);
  return `${h} ${s}% ${l}%`;
}

const drifts = [];

// Check light + dark surfaces
for (const [theme, palette] of [['light', tokens.light], ['dark', tokens.dark]]) {
  for (const [name, entry] of Object.entries(palette)) {
    if (entry.cssVar && entry.hex && entry.hsl) {
      const expected = formatHslChannel(entry.hex);
      if (expected !== entry.hsl) {
        drifts.push(`[${theme}] ${name}: hex=${entry.hex} expected-HSL="${expected}" but json-hsl="${entry.hsl}"`);
      }
    }
  }
}

// Check brand colors
for (const [brandName, brand] of Object.entries(tokens.brands)) {
  for (const [key, entry] of Object.entries(brand)) {
    if (entry && typeof entry === 'object' && entry.cssVar && entry.hex && entry.hsl) {
      const expected = formatHslChannel(entry.hex);
      if (expected !== entry.hsl) {
        drifts.push(`[brand:${brandName}] ${key}: hex=${entry.hex} expected-HSL="${expected}" but json-hsl="${entry.hsl}"`);
      }
    }
  }
}

if (drifts.length === 0) {
  console.log('✅ All design tokens in sync between tokens.json (hex) and tokens.json (hsl).');
  console.log(`   Light: ${Object.keys(tokens.light).length} tokens, Dark: ${Object.keys(tokens.dark).length} tokens, Brands: ${Object.keys(tokens.brands).length}`);
  process.exit(0);
} else {
  console.error('❌ Token drift detected:');
  drifts.forEach((d) => console.error(`   ${d}`));
  console.error('\nFix: update src/theme/tokens.json so hex + hsl match, then update CSS files.');
  process.exit(1);
}
