# WIRtschaft 2.0 — Claude-Design-Files

> **Stand:** 2026-07-23
> **Zweck:** Visuelle Spec-SSOT, parallel zu Welle 4-5 Implementation.
> **Pattern:** Übernommen von Lexiclaw (`lexiclaw/docs/drafts/*.dc.html` + `lexiclaw/docs/architecture/*.dc.html`).

## Files

| Datei | Inhalt | Zweck | Größe |
|---|---|---|---|
| `Wirtschaft-Sitemap.dc.html` | 41 Routes, 5 Rollen-Filter, Search, klickbar | Sitemap-SSOT | ~15KB |
| `Wirtschaft-Userflows.dc.html` | 5 Schlüssel-Flows (Discovery, Purchase, Kanban, CRUD, Verify) | User-Flow-SSOT | ~26KB |
| `Wirtschaft-Komponenten-Referenz.dc.html` | 9 shadcn-Primitives + 9 Domain-Components + 3 Page-Layouts + Tokens | Component-SSOT | ~28KB |
| `Wirtschaft-Wireframes.dc.html` | 6 Key-Pages (Landing, Map, Browser, Checkout, Dashboard, Admin-Verify) | Visuelle Page-Specs | ~26KB |

**Total:** 4 Dateien, ~95KB, standalone HTML (Tailwind via CDN, vanilla JS).

## Wie zu nutzen

### 1. Stakeholder-Review

```bash
# Lokal öffnen
open docs/design/Wirtschaft-Sitemap.dc.html
# Oder im Browser: file://...docs/design/Wirtschaft-Sitemap.dc.html
```

**Features:**
- Search: Filter nach Route/Page
- Role-Filter: Public, Consumer, Producer, Municipal, Admin
- Klick auf Route: Zeigt Detail (Pfad, Title, Description, Spec-Reference)

### 2. Implementation-Agents

**Onboarding-Flow:**
1. Lies `Wirtschaft-Sitemap.dc.html` → versteht alle Routes
2. Lies `Wirtschaft-Userflows.dc.html` → versteht Schlüssel-Interaktionen
3. Lies `Wirtschaft-Komponenten-Referenz.dc.html` → findet passende Components
4. Lies `Wirtschaft-Wireframes.dc.html` → visuelles Bild der Page-Layouts
5. Liest den entsprechenden Plan in `docs/superpowers/plans/welle-{N}-*.md`
6. Implementiert

### 3. Token-Export

Tokens aus `Wirtschaft-Komponenten-Referenz.dc.html` (Tab "Design-Tokens") können via **Style-Dictionary** direkt in `src/styles/tokens-light.json` und `tokens-dark.json` exportiert werden.

```bash
# Optional: scripts/design/export-tokens.js
npx style-dictionary build --config style-dictionary.config.json
```

## Workflow-Integration

```
Welle 4-5 Plan → .dc.html (visuelle Spec) → Code (shadcn-UI + Tokens)
        ↓              ↓                          ↓
   Spec-Text    Wireframes + Userflows      Implementation
```

## Cross-References

- **Welle 4 Plan 03** (Routing-Guards): referenziert Sitemap.dc.html
- **Welle 4 Plan 04** (UI-i18n): referenziert Komponenten-Referenz.dc.html
- **Welle 5 Plan 01-06** (Pages): referenziert Wireframes.dc.html
- **Konzept-PR #19** (WIRtschaft-Neukonzeption): referenziert alle 4

## Token-Mapping (Komponenten-Referenz → Code)

| Wireframe-Token | Code-Token (M3) | Verwendung |
|---|---|---|
| `#347356` (primary) | `--color-primary: 52 115 86` | Buttons, Links, Active-States |
| `#fafaf7` (surface) | `--color-surface: 253 252 247` | Haupt-Hintergrund |
| `#347356` (primary-border) | `--border-primary: #347356` | Card-Hover, Active-Tabs |
| Space Grotesk | `--font-brand: Jakarta` (geplant) ODER Space Grotesk | Headlines, Brand-Logo |
| Inter | `--font-plain: Inter` | Body, UI |
| 4px xs | `--spacing-xs: 4px` | Tight-Spacing |
| 8px sm | `--spacing-sm: 8px` | Default-Gap |
| 16px md | `--spacing-md: 16px` | Section-Gap |
| 24px lg | `--spacing-lg: 24px` | Page-Gap |
| 32px xl | `--spacing-xl: 32px` | Hero-Gap |

## Aktualisieren

Wenn neue Pages hinzukommen oder Routen sich ändern:
1. Update jeweilige `.dc.html`
2. Update Sitemap-Count (Skript: manuelle Anpassung)
3. Commit mit `docs(design): update sitemap/wireframes/...`

## Bekannte Limitationen

- **Standalone HTML**: Nicht Teil des Builds, müssen manuell geöffnet werden
- **Kein Live-Sync mit Code**: `.dc.html` ist manuelle Spec, nicht generiert
- **Kein Token-Build**: Style-Dictionary-Integration ist optional
- **Mockups sind Low-Fi**: Für Stakeholder-Reviews, nicht für finale Visualisierungen
