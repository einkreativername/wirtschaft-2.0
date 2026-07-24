#!/usr/bin/env node
/**
 * One-time VAPID key generator for Web-Push (Welle 4 Plan 05).
 * Writes keys into monorepo .env.development if missing.
 * Never commit generated private keys.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');
const envFile = path.join(root, '.env.development');
const webappEnv = path.join(root, 'apps/webapp/.env.development');

// web-push lives in apps/server (workspace package)
const require = createRequire(path.join(root, 'apps/server/package.json'));
const webpush = require('web-push');
const keys = webpush.generateVAPIDKeys();

function ensureKeys(filePath, { includePrivate }) {
  let content = '';
  if (fs.existsSync(filePath)) {
    content = fs.readFileSync(filePath, 'utf-8');
    if (content.includes('VAPID_PUBLIC_KEY=') && !content.includes('VAPID_PUBLIC_KEY=\n') && !/VAPID_PUBLIC_KEY=\s*$/m.test(content.split('VAPID_PUBLIC_KEY=')[1]?.split('\n')[0] ?? '')) {
      const existing = content.match(/VAPID_PUBLIC_KEY=(.+)/)?.[1]?.trim();
      if (existing) {
        console.log(`⚠️  VAPID keys already present in ${path.relative(root, filePath)}`);
        return false;
      }
    }
  } else {
    content = '';
  }

  // Strip empty VAPID placeholders
  content = content
    .split('\n')
    .filter((line) => !line.startsWith('VAPID_PUBLIC_KEY=') && !line.startsWith('VAPID_PRIVATE_KEY=') && !line.startsWith('VAPID_SUBJECT=') && !line.startsWith('VITE_VAPID_PUBLIC_KEY='))
    .join('\n')
    .trimEnd();

  content += `\n\n# VAPID-Keys für Web-Push (Welle 4 Plan 05) — generated ${new Date().toISOString()}\n`;
  if (includePrivate) {
    content += `VAPID_PUBLIC_KEY=${keys.publicKey}\n`;
    content += `VAPID_PRIVATE_KEY=${keys.privateKey}\n`;
    content += `VAPID_SUBJECT=mailto:hello@wirtschaft.local\n`;
  } else {
    content += `VITE_VAPID_PUBLIC_KEY=${keys.publicKey}\n`;
  }

  fs.writeFileSync(filePath, content + '\n');
  console.log(`✅ Wrote VAPID keys to ${path.relative(root, filePath)}`);
  return true;
}

ensureKeys(envFile, { includePrivate: true });
ensureKeys(webappEnv, { includePrivate: false });
console.log('⚠️  Private key must never be committed to git.');
