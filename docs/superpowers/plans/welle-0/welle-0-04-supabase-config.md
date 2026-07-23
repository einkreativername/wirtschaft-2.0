# Welle 0 Plan 04: Supabase-Konfiguration (.env + Auth + Storage)

> **Status:** Draft
> **Repo:** wirtschaft-server, wirtschaft-webapp
> **Geschätzter Aufwand:** 1 Stunde

## Goal

`wirtschaft-server` und `wirtschaft-webapp` haben vollständige `.env.example`-Dateien mit allen benötigten Variablen. Plus Supabase-Auth- und Storage-Konfiguration.

## Task 1: wirtschaft-server .env.example

**Files:**
- Create: `.env.example` (Server)
- Create: `.env.production.example` (Server, prod-spezifisch)
- Create: `docs/runbooks/supabase-setup.md` (Anleitung für Sebi)

**File:** `.env.example`

```bash
# ── Server ─────────────────────────────────────────────────────────
NODE_ENV=development
PORT=3001
LOG_LEVEL=debug

# ── Database (Supabase) ────────────────────────────────────────────
DATABASE_URL=postgres://postgres.PROJECT_REF:PASSWORD@aws-1-us-east-1.pooler.supabase.com:6543/postgres?sslmode=require&pgbouncer=true&schema=wirtschaft2_dev
DIRECT_URL=postgres://postgres.PROJECT_REF:PASSWORD@aws-1-us-east-1.pooler.supabase.com:5432/postgres?sslmode=require

# ── Redis (Railway/Upstash) ────────────────────────────────────────
REDIS_URL=redis://default:PASSWORD@redis.railway.internal:6379

# ── Auth (generiere mit: openssl rand -base64 32) ──────────────────
JWT_SECRET=REPLACE_WITH_OPENSSL_RAND_BASE64_32
JWT_REFRESH_SECRET=REPLACE_WITH_OPENSSL_RAND_BASE64_32
ENCRYPTION_KEY=REPLACE_WITH_OPENSSL_RAND_BASE64_32

# ── Google OAuth (https://console.cloud.google.com) ───────────────
GOOGLE_CLIENT_ID=REPLACE_FROM_GOOGLE_CLOUD_CONSOLE
GOOGLE_CLIENT_SECRET=REPLACE_FROM_GOOGLE_CLOUD_CONSOLE
GOOGLE_REDIRECT_URI=http://localhost:3001/auth/google/callback

# ── Stripe ─────────────────────────────────────────────────────────
STRIPE_SECRET_KEY=sk_test_REPLACE_FROM_STRIPE_DASHBOARD
STRIPE_WEBHOOK_SECRET=whsec_REPLACE_FROM_STRIPE_DASHBOARD

# ── CORS ──────────────────────────────────────────────────────────
CORS_ORIGIN=http://localhost:5173

# ── Service Token (Backend ↔ Worker) ──────────────────────────────
SERVICE_TOKEN=REPLACE_WITH_RANDOM_TOKEN_MIN_32_CHARS

# ── SMTP (Email) ──────────────────────────────────────────────────
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=REPLACE
SMTP_PASSWORD=REPLACE
SMTP_FROM=noreply@wirtschaft.knaux.eu
```

**File:** `docs/runbooks/supabase-setup.md`

```markdown
# Supabase-Setup für wirtschaft-2.0

## 1. Project auswählen

Verwende das bestehende Supabase-Projekt `rgugalgtcsdsztnqdgnj` (digital-dorf-Instanz).

## 2. Schemas anlegen (Welle 0)

\`\`\`bash
bash scripts/setup/init-supabase-schemas.sh
\`\`\`

Erstellt:
- `wirtschaft2` (Production)
- `wirtschaft2_dev` (Development)

## 3. Database-URL aus Supabase holen

1. Supabase-Dashboard → Project → Settings → Database
2. "Connection string" → "URI"
3. Mode: "Transaction" (für PgBouncer) und "Session" (für Migrationen)
4. In `.env` eintragen:
   - `DATABASE_URL=...?schema=wirtschaft2_dev` (für Pooler-Connection, Transaktionen)
   - `DIRECT_URL=...?schema=wirtschaft2` (für direkte Connection, Migrations)

## 4. Auth-Provider konfigurieren

1. Supabase-Dashboard → Authentication → Providers
2. Google aktivieren:
   - Client-ID aus Google-Cloud-Console
   - Client-Secret aus Google-Cloud-Console
   - Redirect-URL: `https://api.knaux.eu/wirtschaft/auth/google/callback`
3. Email aktivieren (für Magic-Link falls gewünscht)

## 5. Storage-Buckets anlegen (Welle 1)

\`\`\`sql
-- Bucket: product-images
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT DO NOTHING;

-- Bucket: producer-profiles
INSERT INTO storage.buckets (id, name, public)
VALUES ('producer-profiles', 'producer-profiles', true)
ON CONFLICT DO NOTHING;

-- Bucket: pickup-locations
INSERT INTO storage.buckets (id, name, public)
VALUES ('pickup-locations', 'pickup-locations', true)
ON CONFLICT DO NOTHING;
\`\`\`

## 6. Storage-Policies

\`\`\`sql
-- Public Read auf alle Buckets
CREATE POLICY "Public Read" ON storage.objects
  FOR SELECT USING (bucket_id IN ('product-images', 'producer-profiles', 'pickup-locations'));

-- Authenticated Upload (Producer-Owned)
CREATE POLICY "Producer Upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'product-images'
    AND auth.uid() IS NOT NULL
  );
\`\`\`

## 7. Test-Connection

\`\`\`bash
# Mit psql
psql "$DATABASE_URL" -c "SELECT 1 as connected"

# Mit wirtschaft-server (in Welle 1)
cd wirtschaft-server
npm run db:generate
npm run db:push  # Schema-Apply
\`\`\`
```

## Task 2: wirtschaft-webapp .env.example

**File:** `wirtschaft-webapp/.env.example`

```bash
# ── Webapp ─────────────────────────────────────────────────────────
VITE_APP_NAME=WIRtschaft
VITE_APP_URL=http://localhost:5173

# ── API ────────────────────────────────────────────────────────────
VITE_API_URL=http://localhost:3001

# ── Google OAuth ──────────────────────────────────────────────────
VITE_GOOGLE_OAUTH_CLIENT_ID=REPLACE_FROM_GOOGLE_CLOUD_CONSOLE

# ── Stripe (Client) ───────────────────────────────────────────────
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_REPLACE_FROM_STRIPE_DASHBOARD

# ── Map (optional) ────────────────────────────────────────────────
VITE_MAP_TILES_URL=https://tiles.openfreemap.org/styles/liberty
VITE_MAP_DEFAULT_CENTER_LAT=47.6597
VITE_MAP_DEFAULT_CENTER_LNG=9.4753
VITE_MAP_DEFAULT_ZOOM=10
```

## Verification Checklist

- [ ] wirtschaft-server/.env.example hat alle Variablen mit Kommentaren
- [ ] wirtschaft-webapp/.env.example hat VITE_-Präfix (Client-Side)
- [ ] docs/runbooks/supabase-setup.md ist vollständig
- [ ] Sebi kann anhand der Doku Supabase ohne Hilfe konfigurieren
- [ ] Keine Secrets in Git committed (nur .env.example, nie .env)

**Commit:** `chore(env): add comprehensive .env.example + supabase setup runbook`
