#!/bin/bash
# Re-deploy der Webapp mit einer öffentlichen HTTPS-API nach Railway-Deploy.
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "Usage: $0 <railway-api-url>" >&2
  exit 1
fi

validate_public_api_url() {
  node - "$1" <<'NODE'
let url;
try {
  url = new URL(process.argv[2]);
} catch {
  console.error('VITE_API_BASE muss eine absolute HTTPS-URL sein.');
  process.exit(1);
}
const hostname = url.hostname.toLowerCase();
const localHosts = new Set(['localhost', '127.0.0.1', '0.0.0.0', '[::1]', '::1']);
if (url.protocol !== 'https:' || localHosts.has(hostname) || hostname.endsWith('.localhost') || url.username || url.password) {
  console.error('VITE_API_BASE muss öffentlich per HTTPS erreichbar und ohne Credentials sein.');
  process.exit(1);
}
NODE
}

API_URL="$1"
validate_public_api_url "$API_URL"
WEBAPP_DIR="$(cd "$(dirname "$0")/../apps/webapp" && pwd)"
cd "$WEBAPP_DIR"

echo 'Aktualisiere VITE_API_BASE auf Vercel (production).'
vercel env rm VITE_API_BASE production --yes
printf '%s' "$API_URL" | vercel env add VITE_API_BASE production --force

echo 'Ziehe und prüfe die tatsächlich verwendete Production-Konfiguration.'
vercel env pull .env.production --environment=production --yes
PULLED_API_URL="$(node - .env.production <<'NODE'
const { readFileSync } = require('node:fs');
const line = readFileSync(process.argv[2], 'utf8').split(/\r?\n/).find((entry) => /^VITE_API_BASE=/.test(entry));
if (!line) {
  console.error('VITE_API_BASE fehlt in der gezogenen Production-Konfiguration.');
  process.exit(1);
}
let value = line.slice('VITE_API_BASE='.length).trim();
if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
process.stdout.write(value);
NODE
)"
validate_public_api_url "$PULLED_API_URL"

echo 'Baue Webapp mit der geprüften Production-Konfiguration.'
rm -rf .vercel/output
vercel build --prod --yes

echo 'Deploye geprüften Build nach Production.'
vercel deploy --prebuilt --prod --yes
echo 'Deployment abgeschlossen: https://wirtschaft-2-0.vercel.app'
