---
paths:
  - "webapp/**"
  - "apps/**/src/**"
  - "src/**/*.{tsx,jsx,css,scss}"
  - "frontend/**"
---

# Frontend UI

Path-scoped. Produktspezifische IA bleibt im Ziel-Repo.

## Design

- Tokens / CSS-Variablen statt Hardcode-Hex
- Eine Komponentenbibliothek nutzen, nicht parallel erfinden
- Kein Light/Dark-Toggle einbauen, wenn das Projekt dark-only ist

## State

- Eine HTTP-Hilfsfunktion, kein wildes `fetch` in Komponenten
- KPI-Totals aus der gemeinsamen Query, nie `array.length` auf limitierten Listen
- Server-State in einem Query-Cache, nicht in ad-hoc `useState`

## A11y

- Icon-only Controls: `aria-label`
- Sichtbarer Focus-Ring, Tastatur erreichbar
- Dialoge/Sheets: Focus-Trap, Escape schließt
- Loading / Empty / Error für jede datengetriebene Fläche

## Struktur

- Neue Seiten lazy routen
- Archive/Legacy-Pfade nicht re-importieren
- Irreversible Aktionen brauchen Confirm-Copy
