# WIRtschaft 2.0 — Colleague-Demo Deploy

Stand: 2026-08-19. Ziel: in 15 Min lauffähige Demo auf Vercel + Railway.

## Status-Übersicht

| Komponente | URL / Pfad | Status |
|---|---|---|
| Webapp (Frontend) | https://wirtschaft-2-0.vercel.app | ✅ live (Marketing/Landing) |
| Webapp-Projekt | Vercel `wirtschaft-2-0` (knaux-Account) | ✅ erstellt + verlinkt |
| ENV auf Vercel | 5 Variablen gesetzt (siehe unten) | ✅ |
| Server (Backend) | Railway (noch nicht deployed) | ⏳ manuell |
| API-Base für Webapp | `https://wirtschaft-2-0-api.up.railway.app` (Platzhalter) | ⏳ nach Railway-Deploy updaten |

## Was schon steht (Webapp)

Die Webapp ist live unter **https://wirtschaft-2-0.vercel.app**. Marketing,
Landing, Beta-Banner, statische Pages funktionieren sofort. **Alles was einen
Login braucht (Discover, Karte, Produkte, Orders, Messages) zeigt noch
Netzwerkfehler / 401**, bis der Server steht.

ENV-Variablen auf Vercel (Production):
- `VITE_API_BASE=https://wirtschaft-2-0-api.up.railway.app` *(Platzhalter)*
- `VITE_VAPID_PUBLIC_KEY=<key aus .env.development>`
- `VITE_MAPTILER_STYLE=streets-v2`
- `VITE_SHOW_BETA_BANNER=true`
- `VITE_RELEASE=demo-2026-08-19`

## Railway-Deploy (Server) — 10 Min

### Voraussetzungen
- Railway-Account mit aktivem Projekt (oder neues erstellen)
- Railway CLI installiert: `brew install railway` (oder `npm i -g @railway/cli`)
- Eingeloggt: `railway login`

### Schritt-für-Schritt

1. **Railway-Projekt erstellen** (im Dashboard oder CLI):
   ```bash
   cd /Users/sk/Projects/wirtschaft-2.0
   railway init --name wirtschaft-2-0
   ```

2. **Postgres hinzufügen** (im Dashboard: "+ New" → "Database" → "PostgreSQL"):
   ```bash
   railway add --plugin postgresql
   ```
   → setzt automatisch `DATABASE_URL` für den Service.

3. **Redis hinzufügen** (für BullMQ-Jobs):
   ```bash
   railway add --plugin redis
   ```
   → setzt automatisch `REDIS_URL`.

4. **Server-Service konfigurieren**:
   - **Root Directory: leer lassen** (Repository-Root, nicht `apps/server`).
     Der Docker-Build-Kontext muss Lockfile, `packages/shared` und
     `apps/server` sehen. `railway.toml` liegt deshalb im Repo-Root und setzt
     `dockerfilePath = "apps/server/Dockerfile"`.
   - Im Dashboard: "Settings" → "Build" → **Builder: Dockerfile**,
     **Dockerfile Path: `apps/server/Dockerfile`**.

5. **ENV-Variablen setzen** (im Service-Dashboard → "Variables"):

   | Variable | Wert |
   |---|---|
   | `NODE_ENV` | `production` |
   | `LOG_LEVEL` | `info` |
   | `CORS_ALLOWED_ORIGINS` | `https://wirtschaft-2-0.vercel.app,https://wirtschaft-2-0-knaux.vercel.app` |
   | `CORS_ALLOW_ORB_LOCAL` | optional. Default in Production `false`, sonst `true`. `true`/`1` erlaubt lokale OrbStack-Origins (`http(s)://*.orb.local`) mit Credentials; ohne Flag bleiben sie in Production blockiert. |
   | `JWT_SECRET` | `openssl rand -hex 64` (min. 32 Zeichen; `JWT_ACCESS_SECRET` gilt nur als Alias, wenn `JWT_SECRET` fehlt) |
   | `JWT_REFRESH_SECRET` | `openssl rand -hex 64` (optional, sonst fällt der Service-Token auf `JWT_SECRET` zurück) |
   | `VAPID_PUBLIC_KEY` | via `npx web-push generate-vapid-keys` (optional, Push fällt sonst aus) |
   | `VAPID_PRIVATE_KEY` | via `npx web-push generate-vapid-keys` |
   | `VAPID_SUBJECT` | `mailto:hello@wirtschaft.local` |
   | `EMAIL_FROM` | Absender, den `lib/email.ts` liest (Default `noreply@wirtschaft.local`) |
   | `BASE_URL` | Link-Basis in Mails, gelesen von `getBaseUrl()` (Default `http://localhost:5173`) |
   | `RESEND_API_KEY` | optional; ohne Key werden Mails nur geloggt |
   | `SEED_DEMO_DATA` | `1` oder `true` (legt Test-User + Konstanz-Daten an) |
   | `DEMO_MODE` | `1` oder `true` schaltet `POST /auth/demo-login` frei. Vor Real-Launch aus. |
   | `COOKIE_SECURE` | optional. Default `true` in production. Für HTTP (nicht Railway) `false`. |
   | `COOKIE_SAMESITE` | optional, Default `lax`. `none` nur zusammen mit `COOKIE_SECURE=true`, sonst `lax`. |
   | `AUTH_RATE_LIMIT_MAX` | optional, Default `10` Requests pro IP auf `/auth/*`. |
   | `AUTH_RATE_LIMIT_WINDOW_MS` | optional, Default `900000` (15 Minuten). |
   | `AUTH_RATE_LIMIT_DISABLED` | optional. `1` schaltet jeden `createRateLimiter` ab, auch `/auth`. In production leer lassen. |
   | `TRUST_PROXY` | hinter dem Railway-/nginx-Proxy `1` (Hop-Anzahl) oder `true`. Default aus; ohne Wert teilen sich Clients einen Rate-Limit-Topf (`ERR_ERL_UNEXPECTED_X_FORWARDED_FOR`). |
   | `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | leer lassen (Checkout im UI ohne Zahlungsbutton, Server antwortet 503 `PAYMENTS_UNAVAILABLE`) |
   | `PLAUSIBLE_API_KEY` / `PLAUSIBLE_SITE_ID` | leer lassen |

   `ENCRYPTION_KEY` und `SMTP_*` liest der Server derzeit nicht. Nicht setzen.
   `DATABASE_URL` und `REDIS_URL` werden automatisch von den Plugins gesetzt.
   Die Migrationen legen das Schema `wirtschaft2` an und brauchen die Extension `pg_trgm`.
   Geprüft gegen Postgres 18.6 (Railway liefert voraussichtlich 18, nicht 16).

6. **Deploy triggern**:
   ```bash
   railway up
   ```
   Oder via Dashboard "Deploy" → "Trigger Deploy". Beim ersten Build läuft
   das Dockerfile durch (ca. 3-5 Min), dann startet der Server.

7. **Logs checken**:
   ```bash
   railway logs --service wirtschaft-2-0
   ```
   Erwartete Ausgabe:
   ```
   ▶️  WIRtschaft server starting...
   ▶️  Running DB migrations...
   ✅ 12 migration(s) applied
   ▶️  Seeding demo data...
   ✅ Starting node server...
   wirtschaft-server listening on :3001
   ```

8. **Healthcheck verifizieren**:
   ```bash
   curl https://<railway-url>/health
   # → {"status":"ok",...}
   ```

### Railway-URL notieren

Die generierte URL sieht aus wie `https://wirtschaft-2-0-api.up.railway.app`
(oder ähnlich). Steht im Service-Dashboard unter "Settings" → "Domains".

## VITE_API_BASE updaten (Webapp → Server verbinden)

Sobald die Railway-URL feststeht und per HTTPS erreichbar ist:

```bash
cd /Users/sk/Projects/wirtschaft-2.0
scripts/redeploy-webapp.sh "$STAGING_API_URL"
```

Das Script zieht die Production-Variablen vor dem lokalen Build und bricht ab,
wenn `VITE_API_BASE` fehlt, nicht HTTPS verwendet oder auf localhost zeigt.
Damit wird nicht irrtümlich eine lokale Shell-Datei statt der tatsächlichen
Vercel-Konfiguration deployed. Erst ein erfolgreicher HTTPS-Login belegt die
funktionierende Verbindung; das Deployment allein ist kein Pilotnachweis.

## Test-User nach Seeding

`SEED_DEMO_DATA=1` oder `SEED_DEMO_DATA=true` legt automatisch an (Passwort überall `Test1234!`):
- `audit-consumer@wirtschaft.local` (Verbraucher)
- `audit-producer@wirtschaft.local` (Erzeuger)
- `audit-admin@wirtschaft.local` (Admin)
- `audit-muni@wirtschaft.local` (Kommune)
- + Konstanz-Sample-Daten (Groups, Produkte, Reviews)

## Quick-Reference

| Was | Wo |
|---|---|
| Webapp live | https://wirtschaft-2-0.vercel.app |
| Vercel-Projekt | https://vercel.com/knaux/wirtschaft-2-0 |
| Vercel-Logs | `cd apps/webapp && vercel logs wirtschaft-2-0.vercel.app` |
| Railway-Logs | `railway logs --service wirtschaft-2-0` |
| Re-Deploy Webapp | `scripts/redeploy-webapp.sh "$STAGING_API_URL"` (prüft und zieht Production-ENV vor dem Build) |
| Re-Deploy Server | `railway up` oder via Dashboard |
| ENV updaten (Webapp) | `cd apps/webapp && vercel env add NAME value production` |
| ENV updaten (Server) | `railway variables --set "KEY=value"` |

## Bekannte Limitierungen (Demo-Stand)

- **Stripe**: Keys leer → Checkout zeigt keine Zahlung. `POST /orders/checkout` antwortet 503 `PAYMENTS_UNAVAILABLE` statt 500.
- **SMTP**: leer → Registrierungs-/Reset-Emails werden nur geloggt
- **VAPID-Push**: Public Key leer (`VITE_VAPID_PUBLIC_KEY`) → kein Push-Button, keine Fehlermeldung. Private Key leer → Versand serverseitig aus.
- **MapTiler-Key**: leer → nutzt OpenFreeMap-Fallback (kostenlos, evtl. langsamer)
- **Plausible**: leer → Analytics aus
- **TLS/Cert**: Railway handled automatisch via `*.up.railway.app`

Für den Colleague-Showcase reicht: Login + Discover + Karte + Produkt-Detail.
Stripe/Push/Email sind nice-to-have, nicht Show-Stopper.
