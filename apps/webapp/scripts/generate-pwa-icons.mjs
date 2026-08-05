// Generate PWA icons from favicon-dorflife.svg
// Run: node apps/webapp/scripts/generate-pwa-icons.mjs
// Sharp lives in apps/server/node_modules (not installed for webapp to save bundle)
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const publicDir = join(__dirname, '..', 'public');
const iconsDir = join(publicDir, 'icons');
await mkdir(iconsDir, { recursive: true });

const require = createRequire(import.meta.url);
const sharp = require('../../../node_modules/.pnpm/sharp@0.35.3_@types+node@22.20.1/node_modules/sharp');

const svg = await readFile(join(publicDir, 'favicon-dorflife.svg'));

const sizes = [
  { name: 'icon-192.png', size: 192, background: null },
  { name: 'icon-512.png', size: 512, background: null },
  { name: 'icon-maskable-512.png', size: 512, background: '#347356' },
];

for (const { name, size, background } of sizes) {
  let pipeline;
  if (background) {
    pipeline = sharp({
      create: { width: size, height: size, channels: 4, background },
    }).composite([
      { input: await sharp(svg).resize(Math.floor(size * 0.6), Math.floor(size * 0.6), { fit: 'contain' }).png().toBuffer(), gravity: 'center' },
    ]);
  } else {
    pipeline = sharp(svg).resize(size, size, { fit: 'contain' });
  }
  const out = join(iconsDir, name);
  await pipeline.png().toFile(out);
  console.log(`✓ ${name} (${size}x${size}${background ? ' + bg' : ''})`);
}
console.log('Done.');
