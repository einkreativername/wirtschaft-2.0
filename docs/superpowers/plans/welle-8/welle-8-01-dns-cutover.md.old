# Welle 8 Plan 01: DNS-Cutover

> **Status:** Draft | **Aufwand:** 0.5 Tage

## Goal

DNS-Einträge umstellen: `wirtschaft.knaux.eu` → Vercel, `api.knaux.eu/wirtschaft/*` → Railway.

## Steps

### 1. Vercel-Custom-Domain

1. Vercel-Dashboard → `wirtschaft-webapp` → Settings → Domains
2. Add Domain: `wirtschaft.knaux.eu`
3. Vercel zeigt DNS-Record: `CNAME wirtschaft.knaux.eu → cname.vercel-dns.com`
4. Im DNS-Provider (knaux.eu):
   - CNAME `wirtschaft` → `cname.vercel-dns.com`
   - TTL: 300 (5min)
5. Warten auf DNS-Propagation (bis 1h)
6. Vercel: SSL-Zertifikat automatisch generieren (Let's Encrypt)
7. Test: `curl -I https://wirtschaft.knaux.eu` → 200 OK

### 2. Railway-Custom-Path

1. Railway-Dashboard → `wirtschaft-server` → Settings → Networking
2. Add Custom Domain: `api.knaux.eu/wirtschaft`
3. Railway zeigt DNS-Record: `CNAME api.knaux.eu → <railway-domain>.up.railway.app`
4. Im DNS-Provider:
   - CNAME `api` → `<railway-domain>.up.railway.app`
   - TTL: 300
5. Warten auf DNS-Propagation
6. Test: `curl -I https://api.knaux.eu/wirtschaft/health` → 200 OK

### 3. Wartungs-Modus (optional)

Wenn Daten-Migration gleichzeitig läuft:
- 2.0 zeigt "Wartung" Banner
- 1.0 ist Read-Only (kein Login, keine neuen Orders)

## Tests

- DNS-Propagation: `dig wirtschaft.knaux.eu` → vercel
- DNS-Propagation: `dig api.knaux.eu` → railway
- SSL: `curl -vI https://wirtschaft.knaux.eu 2>&1 | grep -i 'subject\|issuer'`
- Health-Check: `curl https://api.knaux.eu/wirtschaft/health`

## Rollback

Falls Cutover fehlschlägt:
- DNS wieder zurück auf 1.0 (TTL war 300, also ~5min bis Wirkung)
- 1.0-Server aktivieren (war Read-Only)
- Post-Mortem

## Definition of Done

- [ ] wirtschaft.knaux.eu → Vercel (HTTPS 200)
- [ ] api.knaux.eu/wirtschaft/* → Railway (HTTPS 200)
- [ ] SSL-Zertifikate gültig
- [ ] DNS-Propagation vollständig (24h warten)
- [ ] All Quality-Gates PASSED
