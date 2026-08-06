# Dorflife Print-Assets (Welle Branding #B.11)

Druckreife Brand-Assets für Offline-Marketing: Messen, Hofladen, Gemeinde-Veranstaltungen.

## Files

| Datei | Größe | Verwendung | Material-Empfehlung |
|---|---|---|---|
| `roll-up-banner.svg` | 85×200cm | Roll-up-Display, Messe-Stand | 510g/m² PVC-Frontlit, matt |
| `sticker-dorflife.svg` | 10×10cm rund | Aufkleber, Hofladen, Give-Away | Haftpapier weiß, glänzend (full color) |
| `sticker-dorflife-mono.svg` | 10×10cm rund | Newsletter-Beilage, Hangtags, günstige Massenproduktion | Haftpapier weiß, matt (1-Farben-Druck) |
| `tote-bag-pattern.svg` | 35×40cm | Tote-Bag, Merchandise | 140g/m² Baumwolle, natur oder off-white |

## Print-Specs (allgemein)

- **Auflösung:** 300dpi Minimum (SVG → verlustfrei, da Vektor)
- **Farbmodus:** RGB (Druckerei konvertiert nach CMYK)
- **Bleed:** 3mm ringsum
- **Sicherheitsabstand:** 5mm vom Rand für wichtige Elemente
- **Datei-Format-Übergabe:** PDF/X-3 oder SVG direkt
- **Fonts:** Druckerei kann SVG-Fonts nicht einbetten — vor PDF-Export in Pfade konvertieren

## Brand-Farben (CMYK-Annäherungen)

| Brand-Farbe | RGB-Hex | CMYK-Approx | Pantone-C (closest) |
|---|---|---|---|
| Primary (forest-green) | `#347356` | C75 M30 Y70 K15 | 7732 C |
| Accent (coral-red) | `#e85d4d` | C0 M75 Y70 K5 | 7417 C |
| Background (cream) | `#fafaf7` | C0 M0 Y2 K0 | — |
| Text (dark) | `#1a1a1a` | C0 M0 Y0 K90 | Black 6 C |

> **Hinweis:** Die finalen CMYK- und Pantone-Werte sollten mit dem Druckerei-Proof abgeglichen werden. RGB-zu-CMYK-Konvertierung verändert Farben leicht.

## Druckerei-Empfehlung (Deutschland)

- **Online-Druck.de** (flyeralarm / saxoprint alternative) — gut für Roll-up + Sticker
- **Wir machen Druck** — Roll-up-Spezialist
- **Cotton Bee** — nachhaltige Tote-Bags mit Baumwoll-Siebdruck
- **Vistaprint** — international, gut für Sticker-Serien

## Workflow für Druck-Auftrag

1. SVG an Druckerei schicken (oder PDF/X-3-Export mit eingebetteten Fonts/Pfaden)
2. Korrekturabzug (Proof) anfordern — Farbtreue prüfen
3. Bei Tote-Bags: Stoffmuster anfordern (Druck kann je nach Baumwoll-Typ variieren)
4. Lieferung in 5-10 Werktagen (Standard); Express in 2-3 Tagen möglich

## QR-Code auf Roll-up

Der QR-Code-Platzhalter im Roll-up-Banner.svg MUSS vor Druck durch einen echten QR-Code ersetzt werden:

```bash
# QR-Code für https://dorflife.de generieren (z.B. mit qrencode)
qrencode -o qr.png -s 10 -l H "https://dorflife.de"
```

Den QR-Code-Platzhalter dann im SVG-File durch das PNG ersetzen.

## Self-Check vor Druck

- [ ] Datei im richtigen Format (SVG oder PDF/X-3)?
- [ ] Auflösung ≥300dpi (für Raster-Elemente, irrelevant für SVG)?
- [ ] Bleed 3mm ringsum (Druckerei-Vorgabe)?
- [ ] Sicherheitsabstand 5mm für Text/wichtige Elemente?
- [ ] Farben (CMYK) gegen Proof geprüft?
- [ ] QR-Code eingefügt und funktioniert?
- [ ] Dateigröße ≤Druckerei-Limit (meist 50-100MB)?
- [ ] Backup der Original-Datei gespeichert?
