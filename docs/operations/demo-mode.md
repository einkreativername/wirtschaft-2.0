# Demo-Mode Runbook (W13-4)

> **Status:** Implementation done, ENV-Setup manuell
> **Zweck:** 1-Click-Login als Demo-User für Colleague-Showcase
> **Spec:** `docs/superpowers/plans/welle-13/welle-13-04-onboarding-demo.md`

## Was es macht

Mit aktivem Demo-Mode sieht der Login-Screen einen großen "Demo-Mode starten"-Button unter dem normalen Login-Formular. Ein Klick → POST /api/auth/demo-login → JWT-Token → automatischer Login als `demo@wirtschaft.local` (Multi-Role: CONSUMER + PRODUCER + MUNICIPAL + ADMIN, onboarded=true).

Während der Demo-Session zeigt ein gelber Top-Banner "Demo-Mode aktiv" (dismissable per sessionStorage).

## ⚠️ Sicherheit

Der Endpoint `/api/auth/demo-login` ist **standardmäßig DEAKTIVIERT** und gibt 404 zurück. Nur wenn `DEMO_MODE=1` (Server) UND `VITE_DEMO_MODE=true` (Client) gesetzt sind, ist er aktiv.

**Vor Real-Launch MUSS `DEMO_MODE=0` gesetzt werden!** Sonst kann jeder ohne Passwort als Demo-User einloggen.

## ENV-Setup

### Vercel (Frontend)

Im Vercel-Dashboard → Projekt `wirtschaft-2-0` → Settings → Environment Variables:

| Variable | Production-Wert |
|---|---|
| `VITE_DEMO_MODE` | `true` (für Demo), `false` (für Real-Launch) |

Oder via CLI:
```bash
cd apps/webapp
echo "true" | vercel env add VITE_DEMO_MODE production --force
vercel deploy --prebuilt --prod --yes
```

### Railway (Backend)

Im Railway-Dashboard → Service → Variables:

| Variable | Wert |
|---|---|
| `DEMO_MODE` | `1` (für Demo), `0` (für Real-Launch) |

Oder via CLI:
```bash
railway variables --set "DEMO_MODE=1"
```

## Verifizieren

1. Vercel-Redeploy triggern (VITE_DEMO_MODE wird zur Build-Zeit eingebettet)
2. Railway-Redeploy triggern (DEMO_MODE wird zur Runtime gelesen)
3. Browser: https://wirtschaft-2-0.vercel.app/signin öffnen
4. Erwartung: Großes "Demo-Mode starten"-Button unter dem normalen Login-Formular
5. Klick auf Button → Loading-State → Redirect zu /discover
6. Top-Banner: "Demo-Mode aktiv" sichtbar

## Was der Demo-User sieht

Der Demo-User hat:
- **Multi-Roles** ['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN']
- **onboarded=true** (kein Onboarding-Flow)
- **email-verified=true**
- **kein Passwort-Hash** (Login nur via Demo-Endpoint)
- **lastLoginAt** wird bei jedem Demo-Login aktualisiert

Wenn Railway-Deploy mit `SEED_DEMO_DATA=1` (siehe `apps/server/.env.example`), werden zusätzlich Konstanz-Sample-Groups + Produkte + Pickup-Locations geseedet → der User sieht direkt eine gefüllte Plattform.

## Test-Daten-Checkliste

- [ ] Demo-Login Button sichtbar auf /signin
- [ ] Klick → Loading → Redirect zu /discover
- [ ] Top-Banner "Demo-Mode aktiv" sichtbar
- [ ] Header zeigt: Cart/Favorites/Messages/Orders-Icons (auch wenn 0 Counter)
- [ ] Header zeigt: Admin/Region/Group-Dropdowns (Multi-Role sichtbar)
- [ ] Discover-Page zeigt Konstanz-Pins (wenn SEED_DEMO_DATA=1)
- [ ] Group-Dashboard lädt (für Producer-View)
- [ ] Admin-Dashboard lädt (für Admin-View)
- [ ] Municipal-Dashboard lädt (für Municipal-View)
- [ ] Logout funktioniert (Banner verschwindet)

## OFF-Schalten (Real-Launch-Vorbereitung)

1. **Vercel:** `VITE_DEMO_MODE=false` setzen + Redeploy triggern
2. **Railway:** `DEMO_MODE=0` setzen + Redeploy triggern
3. **Smoke-Test:** /signin zeigt kein "Demo-Mode starten"-Button mehr
4. **Security-Audit:** `curl https://<api>/api/auth/demo-login` → 404 NOT_FOUND
5. **Doku:** Diese Runbook-Datei verschieben nach `docs/operations/archive/`

## Notfall: Demo-User löschen

```sql
-- In Railway-Postgres-Console
DELETE FROM refresh_tokens WHERE user_id = (SELECT id FROM users WHERE email = 'demo@wirtschaft.local');
DELETE FROM users WHERE email = 'demo@wirtschaft.local';
```

Der User wird beim nächsten Demo-Login-Aufruf automatisch neu erstellt.
