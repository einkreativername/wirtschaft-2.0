# ADR-0007: Domain-Strategie (Subdomain vs. Path)

- **Status:** Accepted
- **Datum:** 2026-07-23
- **Kontext:** Wo lebt WIRtschaft 2.0 in der Domain-Struktur? Lexiclaw nutzt `app.knaux.eu` (Subdomain). WIRtschaft 1.0 ist auf Vercel unter `app.knaux.eu/wirtschaft` (Path-basiert). Sebi's Hauptdomain ist `knaux.eu`.

## Decision

**Subdomain:** `wirtschaft.knaux.eu` für Webapp, `api.knaux.eu/wirtschaft` für API (oder `wirtschaft-api.knaux.eu`).

Konkret:
- Webapp: `https://wirtschaft.knaux.eu` (Vercel-Deployment mit Custom-Domain)
- API: `https://api.knaux.eu/wirtschaft/*` (Railway-Deployment, Path-basiert)
- Marketing: `https://wirtschaft.knaux.eu` (gleiche Domain, andere Route)
- Static-Assets: `https://wirtschaft.knaux.eu/assets/*` (vom Vercel-CDN)

## Consequences

### Positiv
- Klare Trennung: Lexiclaw (`app.knaux.eu`) ≠ WIRtschaft (`wirtschaft.knaux.eu`)
- SEO-Boost für Subdomain (eigener Google-Index)
- CORS einfacher (Subdomain vs. Path)
- SSL-Zertifikate automatisch (Vercel/Railway managed)
- Klare Brand: "WIRtschaft" als eigenständiges Produkt

### Negativ
- DNS-Setup-Aufwand (CNAME-Records)
- Cookie-Scope beachten (`wirtschaft.knaux.eu` vs. `knaux.eu`)

### Mitigations
- DNS: CNAME `wirtschaft.knaux.eu` → Vercel-Project
- Cookies: `domain: '.knaux.eu'` für Shared-Cookies (z.B. Auth)
- ODER: Separate Cookie-Domains pro Subdomain (sauberer, aber 2 Logins)

## Alternatives Considered

### Path-basiert (1.0-Pattern)
- `https://app.knaux.eu/wirtschaft` für Webapp
- Vorteile: kein DNS-Setup, geteilte Auth-Cookies
- Nachteile: 1.0-User müssen neue URL lernen, CORS komplexer
- **Verworfen**, weil WIRtschaft als eigenständiges Produkt auftreten soll

### Komplett eigene Domain (`wirtschaft.app`)
- 100% unabhängig
- Vorteile: keine Kollision mit Lexiclaw
- Nachteile: SEO-Reset, keine Brand-Assoziation mit `knaux.eu`
- **Verworfen**, weil `knaux.eu` die Brand ist

### Multi-Subdomain (api.wirtschaft, app.wirtschaft, cdn.wirtschaft)
- 3 Subdomains
- Vorteile: maximale Trennung
- Nachteile: 3 DNS-Records, 3 SSL-Zertifikate, mehr Komplexität
- **Verworfen**, weil Overkill für MVP

## Notes

- Lexiclaw: `app.knaux.eu` (Subdomain)
- DigitalDorf: `dorf.local` (Dev), noch keine Production-Domain
- WIRtschaft 1.0: `app.knaux.eu/wirtschaft` (Path)
- Sebi hat 2026-07-23 entschieden: "Eigene Subdomain, klarer als Path"

## Status Update

- 2026-07-23: Accepted (Subdomain)
