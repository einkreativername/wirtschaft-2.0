# Branding #B.11 — Print-/Merch-Assets (Roll-up, Sticker, Tote-Bag)

## Goal

Druckreife Brand-Assets für Offline-Marketing (Messen, Hofladen, Gemeinde-Veranstaltungen). SVG-basiert → vektor-skalierbar, kleine Files, einfach modifizierbar.

- **Roll-up Banner** (85×200cm) — vertikales Hero mit Mark + Tagline + QR-Platzhalter
- **Sticker** (10×10cm round) — Mark + Wordmark, monochrom-druckbar
- **Tote-Bag** (35×40cm printable area) — Edge-Cloud-Pattern mit wiederholtem Mark

## Bestehend

- `docs/brand/dorflife-brand-guidelines.md` — Brand-Voice, Colors, Logo-Specs
- `apps/webapp/public/favicon-dorflife.svg` — Wordmark favicon (klein)
- `apps/webapp/src/components/branding/DorflifeLogo.tsx` — Mark, Wordmark, Hero als React-Component
- Keine dedizierten Print-Assets vorhanden

## Was fehlt

1. `docs/brand/print/roll-up-banner.svg` — 85×200cm vertical, druckfertig mit QR-Platzhalter
2. `docs/brand/print/sticker-dorflife.svg` — 10×10cm round, monochrom + full-color variant
3. `docs/brand/print/tote-bag-pattern.svg` — 35×40cm Pattern, scalable
4. `docs/brand/print/README.md` — Print-Specs (Auflösung, CMYK, Bleed, Druckereien-Empfehlung)
5. `docs/brand/print/druckdaten-checkliste.md` — Was Druckereien brauchen

## Implementation

### 1. Roll-up Banner (85×200cm)

```xml
<svg viewBox="0 0 850 2000" xmlns="http://www.w3.org/2000/svg">
  <!-- Hintergrund: forest-green (Brand primary) -->
  <rect width="850" height="2000" fill="#347356"/>
  <!-- Pixel-Grid-Pattern (subtil) -->
  <defs><pattern id="pixelgrid" ...>...</pattern></defs>
  <rect width="850" height="2000" fill="url(#pixelgrid)" opacity="0.1"/>
  <!-- Dorflife-Logo (Mark + Wordmark) -->
  <g transform="translate(125, 600)">
    <use href="#dorflife-mark" width="600" height="600"/>
    <text x="300" y="800" text-anchor="middle" font-size="120" fill="#fafaf7" font-family="serif">Dorflife</text>
  </g>
  <!-- Tagline -->
  <text x="425" y="1500" text-anchor="middle" font-size="48" fill="#fafaf7">Das Betriebssystem für krisenfeste Regionen</text>
  <!-- URL + QR-Platzhalter (Platzhalter ist ein simpler 200x200 Block) -->
  <rect x="325" y="1650" width="200" height="200" fill="#fafaf7"/>
  <text x="425" y="1900" text-anchor="middle" font-size="36" fill="#fafaf7">dorflife.de</text>
</svg>
```

Specs: 85×200cm @ 300dpi → 10012×23622px. SVG skaliert verlustfrei. Druckerei erwartet CMYK — wir liefern RGB-SVG; Druckerei konvertiert nach CMYK.

### 2. Sticker (10×10cm round)

```xml
<svg viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg">
  <!-- Outer ring (full color) -->
  <circle cx="500" cy="500" r="490" fill="#347356" stroke="#1f4a35" stroke-width="20"/>
  <!-- Mark (Pixel-Art "D") -->
  <g transform="translate(200, 200) scale(0.6)">
    <use href="#dorflife-mark"/>
  </g>
  <!-- Wordmark -->
  <text x="500" y="850" text-anchor="middle" font-size="100" fill="#fafaf7" font-weight="bold">DORFLIFE</text>
</svg>
```

Zwei Varianten:
- `sticker-dorflife.svg` — Full color (forest-green)
- `sticker-dorflife-mono.svg` — Monochrom (für günstigen 1-Farben-Druck)

### 3. Tote-Bag Pattern (35×40cm printable area)

```xml
<svg viewBox="0 0 700 800" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <pattern id="mark-repeat" x="0" y="0" width="200" height="200" patternUnits="userSpaceOnUse">
      <use href="#dorflife-mark" width="100" height="100" x="50" y="50" opacity="0.15"/>
    </pattern>
  </defs>
  <rect width="700" height="800" fill="#fafaf7"/>
  <rect width="700" height="800" fill="url(#mark-repeat)"/>
  <!-- Centered big Mark + Wordmark -->
  <use href="#dorflife-mark" x="200" y="200" width="300" height="300"/>
  <text x="350" y="650" text-anchor="middle" font-size="80" fill="#347356" font-weight="bold">Dorflife</text>
</svg>
```

### 4. Print-README

Dokumentiert:
- File-Liste + Verwendungszweck
- Druck-Specs: 300dpi, CMYK (Druckerei konvertiert), 3mm Bleed
- Empfohlene Materialien:
  - Roll-up: 510g/m² PVC-Frontlit, matt
  - Sticker: Haftpapier weiß, gestanzt
  - Tote-Bag: 140g/m² Baumwolle, Siebdruck
- Druckerei-Empfehlung: online-druck.de, saxoprint.de (DE)
- Datei-Übergabe: PDF/X-3 oder SVG → Druckerei

## Acceptance

- [ ] 3 SVG-Dateien erstellt + committet in `docs/brand/print/`
- [ ] README mit Druck-Specs
- [ ] Druckdaten-Checkliste
- [ ] Mark-Component (existing DorflifeLogo) wird als wiederverwendbares Element in SVGs eingebettet (per `<symbol>`-Tag oder als externer `xlink:href`)
- [ ] Visuelle Qualität: Assets sind auf 1m Abstand erkennbar, Brand-Konsistenz (forest-green + Dorflife-Wordmark)

## Out-of-Scope

- Professionelle Druck-Vorbereitung (CMYK-Konvertierung, ICC-Profile) — Druckerei macht das
- Andere Brand-Varianten (Wirtschaft-Logo, Emerald-Brand) — separates Item, falls Bedarf entsteht
- 3D-Renderings / Mockups — kann folgen
- Animierte Versionen (für Social Media) — separates Item
