# Pilot-Readiness Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die acht Gates aus Welle 14 mit reproduzierbaren Konfigurationen und beobachtbaren Staging-Nachweisen schließen, ohne Demo- oder Production-Daten als Testgrundlage zu missbrauchen.

**Architecture:** Vercel bleibt Frontend-Host; Railway stellt ein separates Staging aus Express, Postgres und Redis bereit. Bestehende Health-, Stripe-, E-Mail-, Sentry- und Backup-Pfade werden gehärtet und nachgewiesen. Externe Schritte erzeugen Evidenz in `docs/operations/evidence/welle-14.md`; fehlende Zugänge blockieren nur das betroffene Gate.

**Tech Stack:** Bash, Node.js 22 `node:test`, Vercel CLI, Railway CLI, Express 4, React 19, Stripe-Testmodus, Resend, Sentry, PostgreSQL, Vitest, Playwright/Browser-Audit.

## Global Constraints

- Keine Produktionsdaten in Staging kopieren; nur synthetische Seeds verwenden.
- Keine Secrets in Git, Tickets, Screenshots, Logs oder Audit-Dokumente.
- Stripe ausschließlich im Testmodus; keine echten Kundendaten oder Karten.
- Restore nur gegen eine frische, eindeutig benannte Staging-/Testdatenbank.
- `SEED_DEMO_DATA`, Demo-Login und Demo-Banner sind keine Pilotkonfiguration.
- Production-Freigabe erfolgt erst nach erfolgreichem Staging-Nachweis.
- Kein direkter Push auf `main`; conventional Commits mit passendem Scope.
- Kein Gate aufgrund lokaler Tests oder einer HTTP-200 allein als vollständig markieren.

## Datei- und Nachweisstruktur

- `scripts/redeploy-webapp.sh`: Vercel-Produktionsbuild mit geschützter API-Basis.
- `scripts/__tests__/redeploy-webapp.test.mjs`: isolierte CLI-Tests mit gefakter Vercel-CLI.
- `apps/server/src/lib/email.ts`: wahrheitsgemäßes Versandergebnis inklusive Provider-ID.
- `apps/server/src/__tests__/lib/email.test.ts`: Provider- und Fehlerverhalten ohne echte Mails.
- `apps/server/src/lib/sentry.ts`: Server-Sentry-Initialisierung und Request-ID-Korrelation.
- `apps/server/src/index.ts`, `apps/server/src/middleware/error.ts`: Initialisierung und 5xx-Capture.
- `apps/server/src/__tests__/middleware/sentry.test.ts`: Request-ID- und 4xx/5xx-Verhalten.
- `scripts/db-restore.sh`: keine Connection-Strings im Restore-Log.
- `scripts/__tests__/db-restore.test.mjs`: Redaction und Zielschutz mit gefakten Postgres-Tools.
- `docs/operations/pilot-staging.md`: ausführbares Staging-/Pilot-Runbook.
- `docs/operations/evidence/welle-14.md`: nur tatsächlich beobachtete IDs, Antworten und Audit-Ergebnisse.

---

### Task 1: W14-1 — Deployment-Konfiguration fail-closed machen

**Files:**
- Modify: `scripts/redeploy-webapp.sh`
- Create: `scripts/__tests__/redeploy-webapp.test.mjs`
- Modify: `docs/operations/deploy-demo.md`

**Interfaces:**
- Consumes: `scripts/redeploy-webapp.sh <https-api-url>` und eine authentifizierte Vercel-CLI im verlinkten `apps/webapp`.
- Produces: Deployabbruch vor `vercel build`, wenn Argument oder gezogenes `VITE_API_BASE` fehlt, nicht HTTPS ist oder auf localhost zeigt.

- [ ] **Step 1: Schreibe die isolierten CLI-Tests**

```javascript
import assert from 'node:assert/strict';
import { chmod, cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const source = join(repo, 'scripts/redeploy-webapp.sh');

async function harness(t, pulledEnv) {
  const dir = await mkdtemp(join(tmpdir(), 'wirtschaft-redeploy-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(join(dir, 'scripts'), { recursive: true });
  await mkdir(join(dir, 'apps/webapp'), { recursive: true });
  await mkdir(join(dir, 'bin'));
  await cp(source, join(dir, 'scripts/redeploy-webapp.sh'));
  const log = join(dir, 'calls.log');
  const fake = join(dir, 'bin/vercel');
  await writeFile(fake, `#!/bin/bash\nprintf '%s\\n' "$*" >> "$CALL_LOG"\nif [ "$1 $2" = "env pull" ]; then printf '%s\\n' "$PULLED_ENV" > .env.production; fi\n`);
  await chmod(fake, 0o755);
  return { dir, log, env: { ...process.env, PATH: `${join(dir, 'bin')}:${process.env.PATH}`, CALL_LOG: log, PULLED_ENV: pulledEnv } };
}

function run(dir, env, url = 'https://api.staging.example') {
  return spawnSync('bash', [join(dir, 'scripts/redeploy-webapp.sh'), url], { cwd: dir, env, encoding: 'utf8' });
}

test('weist localhost im Argument vor jedem Vercel-Aufruf ab', async (t) => {
  const h = await harness(t, 'VITE_API_BASE=https://api.staging.example');
  const result = run(h.dir, h.env, 'http://localhost:3001');
  assert.equal(result.status, 1);
  await assert.rejects(readFile(h.log, 'utf8'));
});

test('bricht bei gezogenem localhost vor Build und Deploy ab', async (t) => {
  const h = await harness(t, 'VITE_API_BASE=http://localhost:3001');
  const result = run(h.dir, h.env);
  assert.equal(result.status, 1);
  const calls = await readFile(h.log, 'utf8');
  assert.match(calls, /env pull \.env\.production --environment=production --yes/);
  assert.doesNotMatch(calls, /build|deploy/);
  assert.doesNotMatch(result.stderr, /localhost:3001/);
});

test('zieht Production-ENV vor Build und deployed erst nach erfolgreicher Prüfung', async (t) => {
  const h = await harness(t, 'VITE_API_BASE=https://api.staging.example');
  const result = run(h.dir, h.env);
  assert.equal(result.status, 0, result.stderr);
  const calls = (await readFile(h.log, 'utf8')).trim().split('\n');
  assert.deepEqual(calls.map((line) => line.split(' ').slice(0, 2).join(' ')), [
    'env rm', 'env add', 'env pull', 'build --prod', 'deploy --prebuilt',
  ]);
});
```

- [ ] **Step 2: Verifiziere Rot**

Run: `node --test scripts/__tests__/redeploy-webapp.test.mjs`
Expected: FAIL; das localhost-Argument erreicht die Vercel-CLI und `env pull` fehlt vor dem Build.

- [ ] **Step 3: Implementiere den minimalen sicheren Ablauf**

Ersetze `scripts/redeploy-webapp.sh` vollständig durch:

```bash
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
```

- [ ] **Step 4: Verifiziere Grün und Shell-Syntax**

Run: `node --test scripts/__tests__/redeploy-webapp.test.mjs && bash -n scripts/redeploy-webapp.sh`
Expected: 3 Tests PASS; `bash -n` ohne Ausgabe und Exit 0.

- [ ] **Step 5: Aktualisiere das Deploy-Runbook und committe**

Ersetze die manuelle Sequenz in `docs/operations/deploy-demo.md` durch:

```bash
cd /Users/sk/Projects/wirtschaft-2.0
scripts/redeploy-webapp.sh "$STAGING_API_URL"
```

Dokumentiere daneben: Das Script zieht Production-ENV vor dem Build und bricht bei fehlendem oder lokalem `VITE_API_BASE` ab. Ein Produktions-Login wird erst nach einem erfolgreichen HTTPS-Request in die Evidenzdatei übernommen.

```bash
git add scripts/redeploy-webapp.sh scripts/__tests__/redeploy-webapp.test.mjs docs/operations/deploy-demo.md
git commit -m "fix(webapp): validate production api before deploy"
```

### Task 2: W14-2 — Eigenes Railway-Staging nachweisen

**Files:**
- Create: `docs/operations/pilot-staging.md`
- Create: `docs/operations/evidence/welle-14.md`

**Interfaces:**
- Consumes: authentifizierte Railway-CLI, Repository-Root mit `railway.toml`, synthetische Seeds.
- Produces: `STAGING_API_URL`, Deploy-ID, Liveness-/Readiness-Antworten und Vier-Rollen-Smoke.

- [ ] **Step 1: Prüfe Zugang und Projektbindung, ohne Variablenwerte auszugeben**

```bash
railway whoami
railway status
```

Expected: eingeloggter Account und eindeutig benanntes Staging-Projekt. Bei Authentifizierungsfehler endet dieser Task blockiert; kein Wechsel auf die alte Platzhalter-URL.

- [ ] **Step 2: Dokumentiere die verbindliche Staging-Konfiguration**

Schreibe in `docs/operations/pilot-staging.md` die vorhandenen Railway-Vorgaben: Repository-Root, `apps/server/Dockerfile`, `/health`, `TRUST_PROXY=1`, `NODE_ENV=production`, `COOKIE_SECURE=true`, `DEMO_MODE=0`, `SEED_DEMO_DATA=0`, `CORS_ALLOW_ORB_LOCAL=false`. `CORS_ALLOWED_ORIGINS` enthält nur die tatsächlich verwendete HTTPS-Staging-Origin und nach Freigabe `https://wirtschaft-2-0.vercel.app`. `DATABASE_URL` und `REDIS_URL` werden als Railway-Referenzen gesetzt, Secrets über die CLI oder das Dashboard und nie in die Datei.

- [ ] **Step 3: Deploye Staging und prüfe beide Health-Endpunkte**

```bash
railway up
curl --fail --silent --show-error "$STAGING_API_URL/health"
curl --fail --silent --show-error "$STAGING_API_URL/health/ready"
```

Expected: Deploy-ID in der CLI; `/health` 200 mit `status=ok`; `/health/ready` 200 mit `status=ready`, Datenbank und Redis erfolgreich. Keine Migration als erfolgreich behaupten, solange die Deploy-Logs sie nicht zeigen.

- [ ] **Step 4: Führe den Vier-Rollen-Smoke aus und erfasse nur nicht-sensitive Evidenz**

Melde nacheinander die vier synthetischen Audit-Konten im Browser an, öffne deren geschützten Zielbereich und prüfe Abmeldung. Erfasse Deploy-ID, Datum, beide HTTP-Status und Rollen-/Zielbereich-Ergebnis in `docs/operations/evidence/welle-14.md`; keine Tokens, Passwörter oder Cookie-Werte kopieren.

```bash
git add docs/operations/pilot-staging.md docs/operations/evidence/welle-14.md
git commit -m "docs: record railway staging readiness"
```

### Task 3: W14-3 — Stripe-Testpfad und Webhook-Idempotenz nachweisen

**Files:**
- Modify: `docs/operations/pilot-staging.md`
- Modify: `docs/operations/evidence/welle-14.md`

**Interfaces:**
- Consumes: bestehender Checkout, `POST /webhooks/stripe`, Stripe-Test-Keys und Stripe CLI/Webhook-Dashboard.
- Produces: Order-ID, PaymentIntent-ID, Event-ID und zweite idempotente Webhook-Antwort.

- [ ] **Step 1: Verifiziere die vorhandenen automatisierten Sicherheitsgates**

```bash
cd apps/server && pnpm vitest run src/__tests__/routes/stripeWebhook.test.ts src/modules/payments/__tests__/paymentService.test.ts
```

Expected: alle ausgewählten Tests PASS, darunter Signatur und Idempotenz. Das ersetzt nicht den externen E2E.

- [ ] **Step 2: Konfiguriere ausschließlich Stripe-Testmodus**

Setze `STRIPE_SECRET_KEY` und `STRIPE_WEBHOOK_SECRET` aus dem Stripe-Testmodus auf dem Staging-Service und `VITE_STRIPE_PUBLISHABLE_KEY` auf dem Staging-Frontend. Der Webhook-Endpunkt ist `$STAGING_API_URL/webhooks/stripe`; mindestens `payment_intent.succeeded`, `payment_intent.payment_failed` und `charge.refunded` werden abonniert. Keys weder ausgeben noch committen.

- [ ] **Step 3: Kaufe mit synthetischen Daten und Testkarte ein**

Im Staging-Browser: Produkt → Warenkorb → Checkout, Testkarte `4242 4242 4242 4242`, gültiges zukünftiges Datum, beliebige dreistellige CVC und Test-PLZ. Keine echte Zahlung auslösen.

Expected: Bestellung sichtbar; nach signiertem `payment_intent.succeeded` Status `CONFIRMED`; Zahlungsdatensatz `SUCCEEDED`.

- [ ] **Step 4: Wiederhole dasselbe Event und dokumentiere die IDs**

Sende dasselbe Stripe-Event erneut. Expected: HTTP 200 mit `received=true` und `idempotent=true`, kein zweiter fachlicher Statuswechsel und kein doppelter Payment-Datensatz. Order-, PaymentIntent- und Event-ID plus UI-/DB-Status in die Evidenzdatei schreiben.

```bash
git add docs/operations/pilot-staging.md docs/operations/evidence/welle-14.md
git commit -m "test(order): document staging stripe evidence"
```

### Task 4: W14-4 — E-Mail-Ergebnis und echten Zustellnachweis härten

**Files:**
- Modify: `apps/server/src/lib/email.ts`
- Modify: `apps/server/package.json`
- Modify: `pnpm-lock.yaml`
- Create: `apps/server/src/__tests__/lib/email.test.ts`
- Modify: `docs/operations/evidence/welle-14.md`

**Interfaces:**
- Consumes: Resend Production-Client und `sendEmail(options)`.
- Produces: `Promise<{ sent: boolean; mocked: boolean; messageId?: string }>`; fehlende Production-Konfiguration ist niemals `sent: true`.

- [ ] **Step 1: Schreibe den failenden Production-Test**

```typescript
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('sendEmail production contract', () => {
  it('meldet fehlenden Provider nicht als gesendet', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('RESEND_API_KEY', '');
    const { sendEmail } = await import('../../../lib/email.js');
    await expect(sendEmail({ to: 'audit@example.com', subject: 'Audit', text: 'Audit', html: '<p>Audit</p>' }))
      .resolves.toEqual({ sent: false, mocked: true });
  });
});
```

- [ ] **Step 2: Verifiziere Rot und installiere den deklarierten Provider**

Run: `cd apps/server && pnpm vitest run src/__tests__/lib/email.test.ts`
Expected: FAIL mit `sent: true` statt `sent: false`.

```bash
pnpm --filter @wirtschaft/server add resend
```

- [ ] **Step 3: Implementiere den minimalen Ergebnisvertrag**

Erweitere den Rückgabetyp in beiden Stellen um `messageId?: string`. Lasse Development/Test unverändert `{ sent: true, mocked: true }` zurückgeben. Ändere den Production-Fallback ohne Client zu:

```typescript
return { sent: false, mocked: true };
```

Behandle auch Resend-Antworten mit `error` als Fehler. Bei Erfolg gilt:

```typescript
const messageId = result.data?.id;
if (!messageId) {
  logger.error({ to: opts.to, subject: opts.subject }, 'Email provider returned no message id');
  return { sent: false, mocked: false };
}
logger.info({ to: opts.to, subject: opts.subject, messageId }, 'Email sent');
return { sent: true, mocked: false, messageId };
```

- [ ] **Step 4: Verifiziere Grün und führe den realen Staging-Versand durch**

```bash
cd apps/server && pnpm vitest run src/__tests__/lib/email.test.ts src/modules/notifications/__tests__/emailService.test.ts
pnpm --filter @wirtschaft/server typecheck
```

Expected: Tests und Typecheck PASS. Danach eine Bestellbestätigung an ein kontrolliertes Staging-Postfach auslösen. Nur `sent=true`, `mocked=false`, eine Provider-Message-ID und sichtbarer Postfach-Eingang schließen das Gate. Diese drei Beobachtungen ohne Absender- oder Mailinhalte mit personenbezogenen Daten dokumentieren.

```bash
git add apps/server/src/lib/email.ts apps/server/src/__tests__/lib/email.test.ts apps/server/package.json pnpm-lock.yaml docs/operations/evidence/welle-14.md
git commit -m "fix(notifications): report real email delivery results"
```

### Task 5: W14-5 — Server-Sentry und Request-ID-Korrelation ergänzen

**Files:**
- Create: `apps/server/src/lib/sentry.ts`
- Modify: `apps/server/src/index.ts`
- Modify: `apps/server/src/middleware/error.ts`
- Modify: `apps/server/package.json`
- Modify: `pnpm-lock.yaml`
- Create: `apps/server/src/__tests__/middleware/sentry.test.ts`
- Modify: `docs/operations/evidence/welle-14.md`

**Interfaces:**
- Consumes: `SENTRY_DSN`, `SENTRY_ENVIRONMENT`, `SENTRY_RELEASE` oder `RAILWAY_GIT_COMMIT_SHA`.
- Produces: `initSentry(): void` und `captureRequestError(error: unknown, requestId: string): void`; nur unbehandelte 5xx werden automatisch erfasst.

- [ ] **Step 1: Schreibe den failenden Error-Handler-Test**

```typescript
import { describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';

const captureRequestError = vi.fn();
vi.mock('../../../lib/sentry.js', () => ({ captureRequestError }));

const { errorHandler } = await import('../../../middleware/error.js');

function response() {
  return { status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() } as unknown as Response;
}

describe('Sentry request correlation', () => {
  it('erfasst unbehandelte Fehler mit Request-ID', () => {
    captureRequestError.mockClear();
    const req = { headers: { 'x-request-id': 'audit-request-id' }, path: '/audit', method: 'GET' } as Request;
    const error = new Error('controlled audit failure');
    errorHandler(error, req, response(), vi.fn());
    expect(captureRequestError).toHaveBeenCalledWith(error, 'audit-request-id');
  });
});
```

- [ ] **Step 2: Verifiziere Rot und installiere Server-Sentry**

Run: `cd apps/server && pnpm vitest run src/__tests__/middleware/sentry.test.ts`
Expected: FAIL, weil das Sentry-Modul nicht existiert.

```bash
pnpm --filter @wirtschaft/server add @sentry/node
```

- [ ] **Step 3: Implementiere Initialisierung und Capture**

`apps/server/src/lib/sentry.ts`:

```typescript
import * as Sentry from '@sentry/node';

export function initSentry(): void {
  const dsn = process.env.SENTRY_DSN ?? '';
  const environment = process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV ?? 'development';
  if (environment !== 'production' || !dsn) return;
  Sentry.init({
    dsn,
    environment,
    release: process.env.SENTRY_RELEASE ?? process.env.RAILWAY_GIT_COMMIT_SHA ?? 'unknown',
    tracesSampleRate: 0.1,
  });
}

export function captureRequestError(error: unknown, requestId: string): void {
  Sentry.withScope((scope) => {
    scope.setTag('requestId', requestId);
    Sentry.captureException(error);
  });
}
```

Importiere `captureRequestError` im Error-Handler und rufe es unmittelbar vor dem vorhandenen `logger.error` für unbehandelte Fehler auf. 4xx bleiben ohne automatisches Event. Importiere `initSentry` in `index.ts` und rufe es nach `load-env.js` und vor `createApp()` auf.

- [ ] **Step 4: Verifiziere Tests und zwei reale Testevents**

```bash
cd apps/server && pnpm vitest run src/__tests__/middleware/sentry.test.ts src/__tests__/index.test.ts
pnpm --filter @wirtschaft/server typecheck
```

Expected: PASS. In Staging einen kontrollierten Frontendfehler und einen kontrollierten Server-5xx mit bekannter Request-ID auslösen. Beide Sentry-Event-IDs, Release und Server-Request-ID in der Evidenzdatei verknüpfen; Alarmempfänger und zugestellten Alarm ebenfalls beobachten. Ohne Alarmzustellung bleibt nur der technische Event-Nachweis bestanden, nicht das vollständige Gate.

```bash
git add apps/server/src/lib/sentry.ts apps/server/src/index.ts apps/server/src/middleware/error.ts apps/server/src/__tests__/middleware/sentry.test.ts apps/server/package.json pnpm-lock.yaml docs/operations/evidence/welle-14.md
git commit -m "feat(server): correlate sentry errors with requests"
```

### Task 6: W14-6 — Restore sicher protokollieren und real verifizieren

**Files:**
- Modify: `scripts/db-restore.sh`
- Create: `scripts/__tests__/db-restore.test.mjs`
- Modify: `docs/operations/pilot-staging.md`
- Modify: `docs/operations/evidence/welle-14.md`

**Interfaces:**
- Consumes: bestehende gzip-SQL-Backups und `DATABASE_URL` einer frisch erstellten Testdatenbank.
- Produces: Restore-Log ohne Connection-String und Vergleich von Tabellen-, Migrations- und Stichprobenzählungen.

- [ ] **Step 1: Schreibe einen Redaction-Test mit gefakten Tools**

Kopiere `db-restore.sh` in ein temporäres Repo, lege ein minimales `backup-audit.sql.gz` an und stelle `gunzip`, `psql` und `du` in ein temporäres `bin`. Der Test läuft mit `CONFIRM=yes` und `DATABASE_URL=postgres://audit-user:audit-password@db.example/wirtschaft_restore_audit?schema=wirtschaft2`; danach darf die kombinierte Ausgabe weder `audit-user` noch `audit-password` noch die vollständige URL enthalten und muss `Restore OK` enthalten.

- [ ] **Step 2: Verifiziere Rot**

Run: `node --test scripts/__tests__/db-restore.test.mjs`
Expected: FAIL, weil das bestehende Script die Ziel-URL ausgibt.

- [ ] **Step 3: Entferne die sensitive Ausgabe**

Ersetze in `scripts/db-restore.sh` ausschließlich:

```bash
echo "ℹ️  Ziel-DB: $DATABASE_URL"
```

durch:

```bash
echo 'ℹ️  Ziel-DB: konfigurierte DATABASE_URL (Wert nicht protokolliert)'
```

- [ ] **Step 4: Verifiziere Grün und restauriere nur in eine frische Testdatenbank**

```bash
node --test scripts/__tests__/db-restore.test.mjs
BACKUP_DIR="$PILOT_BACKUP_DIR" DATABASE_URL="$STAGING_DATABASE_URL" scripts/db-backup.sh
CONFIRM=yes DATABASE_URL="$EMPTY_RESTORE_DATABASE_URL" scripts/db-restore.sh "$PILOT_BACKUP_FILE"
```

Expected: Test PASS, Backup nicht leer, Restore Exit 0. Vor dem Restore muss der DB-Name eindeutig dem Restore-Audit zugeordnet und die Ziel-DB leer sein; niemals Production oder die Quell-DB verwenden.

- [ ] **Step 5: Vergleiche Schema und Daten zählend**

Führe auf Quelle und Ziel getrennt dieselben `psql`-Abfragen für Anzahl Tabellen im Schema `wirtschaft2`, Zeilen in `wirtschaft2.__drizzle_migrations` sowie Stichproben aus `users`, `groups`, `products` und `orders` aus. Werte, Restore-Dateiname und Ziel-DB-Name ohne Credentials dokumentieren. Abweichungen blockieren das Gate.

```bash
git add scripts/db-restore.sh scripts/__tests__/db-restore.test.mjs docs/operations/pilot-staging.md docs/operations/evidence/welle-14.md
git commit -m "fix(db): redact restore target and record drill"
```

### Task 7: W14-7 — Demo-Zugang vollständig abschalten

**Files:**
- Modify: `docs/operations/demo-mode.md`
- Modify: `docs/operations/evidence/welle-14.md`

**Interfaces:**
- Consumes: bestehende Flag-Logik, Vercel-/Railway-Redeploy und Staging-DB.
- Produces: kein Demo-Button, HTTP 404 auf Demo-Login und widerrufene Demo-Sessions.

- [ ] **Step 1: Verifiziere den serverseitigen Default-Test**

```bash
cd apps/server && pnpm vitest run src/__tests__/lib/demo-flag.test.ts src/__tests__/routes/auth-demo.test.ts
```

Expected: PASS; ohne aktives Flag bleibt `/auth/demo-login` 404.

- [ ] **Step 2: Setze und deploye beide Flags**

Setze serverseitig `DEMO_MODE=0`, `SEED_DEMO_DATA=0` und clientseitig `VITE_DEMO_MODE=false`; deploye Server und anschließend den geprüften Frontend-Build. `VITE_SHOW_BETA_BANNER` ist separat und darf nur nach Produktentscheidung geändert werden.

- [ ] **Step 3: Widerrufe Demo-Sessions in Staging**

Lösche in der Staging-DB Refresh-Tokens des Kontos `demo@wirtschaft.local`; sperre oder lösche danach das Demo-Konto. Keine Produktionsdaten als Testeingabe verwenden. Der exakte SQL-Lauf wird nur mit zuvor geprüfter Staging-`DATABASE_URL` ausgeführt und nicht in Logs mit Connection-String dokumentiert.

- [ ] **Step 4: Prüfe UI, Endpoint und alte Session**

```bash
curl --silent --output /dev/null --write-out '%{http_code}\n' --request POST "$STAGING_API_URL/auth/demo-login"
```

Expected: `404`. `/signin` zeigt keinen Demo-Button; ein zuvor ausgestelltes Demo-Refresh-Cookie kann keine neue Session erzeugen. Erst diese drei Beobachtungen in der Evidenzdatei schließen das Gate.

```bash
git add docs/operations/demo-mode.md docs/operations/evidence/welle-14.md
git commit -m "chore(auth): verify pilot demo access is disabled"
```

### Task 8: W14-8 — Browseraudit, Portfolio und Release-Gates schließen

**Files:**
- Modify: `docs/superpowers/plans/welle-13/welle-13-06-browser-audit-nachzug.md`
- Modify: `docs/superpowers/issues/ui-audit-welle-12-pre.md`
- Modify: `docs/superpowers/plans/welle-13/welle-13-00-overview.md`
- Modify: `docs/superpowers/specs/welle-14.md`
- Modify: `docs/operations/evidence/welle-14.md`

**Interfaces:**
- Consumes: aktualisierte Staging-/OrbStack-Webapp, vier Rollen, echte CI-Ausführung und W13-6.
- Produces: nachweisbare Pilotfreigabe oder eine konkret blockierte Release-Entscheidung; kein stilles Überspringen externer Gates.

- [ ] **Step 1: Führe den realen Vier-Rollen-Browseraudit durch**

Prüfe Consumer, Producer, Admin und Municipal mit Login, Logout und geschütztem Zielbereich. Consumer zusätzlich Produkt → Warenkorb → Checkout bis zum bereits nachgewiesenen Stripe-Testabschluss. Prüfe MobileNav mit Tab, Shift+Tab und Escape, Reduced Motion, Offline-/Fehlerzustände sowie VoiceOver auf Landing und SignIn. Jedes Ergebnis mit Datum, Browser und tatsächlichem Befund erfassen; automatisierte axe-Tests nicht als manuellen Audit ausgeben.

- [ ] **Step 2: Aktualisiere W13-6 nur gegen Beobachtungen**

Hake ausschließlich nachgewiesene Acceptance-Punkte ab und korrigiere veraltete Tracker-Einträge auf ihren realen Stand. Neue kritische Befunde erhalten einen eigenen TDD-Fix, bevor die Pilotfreigabe erfolgt.

- [ ] **Step 3: Führe alle lokalen Quality-Gates aus**

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
node --test scripts/__tests__/redeploy-webapp.test.mjs scripts/__tests__/db-restore.test.mjs
git diff --check
```

Expected: alle Commands Exit 0. Bekannte Buildwarnungen separat benennen und nicht als warnungsfreie Ausgabe umdeuten.

- [ ] **Step 4: Verlange echten GitHub-CI-Erfolg**

```bash
gh run list --branch fix/p0-demo-ci --limit 5
gh pr checks 24
```

Expected: ein aktueller Lauf desselben Head-Commits mit tatsächlich ausgeführten, grünen Jobs. `startup_failure` ohne Jobs bleibt blockiert und wird nicht durch lokale Tests ersetzt.

- [ ] **Step 5: Entscheide die Pilotfreigabe anhand aller Nachweise**

Aktualisiere die acht Acceptance-Punkte der Spec und die Evidenzlinks nur bei beobachteten Ergebnissen. Ohne grüne externe Gates bleibt die Freigabe ausgesetzt; Owner und nächste Aktion werden je Blocker in `docs/operations/evidence/welle-14.md` festgehalten.

```bash
git add docs/superpowers/plans/welle-13/welle-13-06-browser-audit-nachzug.md docs/superpowers/issues/ui-audit-welle-12-pre.md docs/superpowers/plans/welle-13/welle-13-00-overview.md docs/superpowers/specs/welle-14.md docs/operations/evidence/welle-14.md
git commit -m "docs: close verified pilot readiness gates"
```
