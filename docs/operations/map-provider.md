# Map-Provider-Konfiguration (Welle #P.8)

> **Stand:** 2026-07-27
> **Status:** Production-Ready (OpenFreeMap) + MapTiler-Support

## Tile-Provider-Optionen

| Provider | Kosten | Performance | Limits | Empfehlung |
|----------|--------|-------------|--------|------------|
| **OpenFreeMap** | Kostenlos | Gut (Community) | ~unbegrenzt | MVP/Development |
| **MapTiler** | Ab $25/mo (Free Tier 100k/mo) | Sehr gut (CDN, komprimiert) | 100k/mo Free | Production |

## Konfiguration

### Default (OpenFreeMap, kostenlos)

Kein Env-Var nötig — funktioniert out-of-the-box.

### MapTiler (Production-empfohlen)

1. **Account erstellen**: https://cloud.maptiler.com (Free Tier verfügbar)
2. **API-Key kopieren**
3. **`.env.production`** setzen:
   ```bash
   VITE_MAPTILER_KEY=dein-map-tiler-key
   VITE_MAPTILER_STYLE=streets-v2  # oder basic, bright, dark, positron
   ```
4. **CSP erlaubt automatisch** `api.maptiler.com` und `cloud.maptiler.com` (in `apps/server/src/app.ts` Production-CSP)

## Welcher Style?

- `streets-v2` (default): **Beste Wahl für Map-Anwendungen** — lesbar, detailliert
- `basic`: Minimalistisch, gut für helle UI
- `bright`: Helle Farben, freundlich
- `dark`: Dunkel, gut für Dark-Mode
- `positron`: Light, CartoDB-Stil

## Kosten (MapTiler Free Tier)

- 100.000 Tile-Requests/Monat
- Eine Karten-View ≈ 10-50 Tiles (Zoom + Pan)
- → ~2.000-10.000 User-Sessions/Monat
- Reicht für Launch + erste 2-3 Monate

## Monitoring

MapTiler-Usage checken: https://cloud.maptiler.com/account/billing

## CSP-Anpassung

Falls ein neuer Tile-Provider hinzugefügt wird, in `apps/server/src/app.ts` ergänzen:
```ts
connectSrc: [..., 'https://api.NEW-PROVIDER.com'],
imgSrc: [..., 'https://api.NEW-PROVIDER.com'],
```

## Tests

- `apps/webapp/src/components/map/__tests__/MapView.test.tsx` — Provider-Selection
- CSP-Manuell testen via Browser DevTools → Console → check für blockierte Tiles
