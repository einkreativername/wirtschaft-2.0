# WIRtschaft 2.0 — Webapp Design-Manifest

> **Single Source of Truth** für das visuelle System. Wenn du eine andere Implementierung (z.B. Figma-Plugin, anderes Frontend, KI-Tool) bauen willst, lies diese Datei + `src/theme/tokens.json` + `src/components/registry.ts`.

## 🎨 Brand

| Brand | Hex | Verwendung | Selector |
|-------|-----|-------------|----------|
| **Forest** (default) | `#347356` | Regional, natürlich, vertrauenswürdig | `:root` |
| **Emerald** (alt) | `#059669` | Modern, energetic — A/B-Test-ready | `:root[data-brand="emerald"]` |

Brand-Switch zur Laufzeit: `<html data-brand="emerald">` setzt alle `--primary*`-Tokens via CSS-Cascade neu.

## 🎨 Color Tokens

Single Source: [`src/theme/tokens.json`](./src/theme/tokens.json)

| Rolle | Light | Dark | CSS-Var |
|-------|-------|------|---------|
| Background | `#fdfcf7` | `#15130f` | `--background` |
| Foreground (text) | `#211f1c` | `#f1efe8` | `--foreground` |
| Primary (Forest) | `#347356` | `#347356` | `--primary` |
| Card | `#ffffff` | `#1c1a15` | `--card` |
| Muted | `#f1f0eb` | `#29261f` | `--muted` |
| Destructive | `#d92d20` | `#c33024` | `--destructive` |
| Success | `#0d9c5e` | `#0fb86f` | `--success` |
| Warning | `#f59e0b` | `#fbb025` | `--warning` |
| Border | `#dcd9d2` | `#363228` | `--border` |

**In Tailwind nutzen** (per `tailwind.config.ts` gemappt):
- `bg-primary`, `text-primary`, `border-primary` (Primary-Color)
- `bg-background`, `text-foreground`, `bg-card`, `text-card-foreground` (Surface/Text)
- `bg-muted`, `text-muted-foreground` (Muted)
- `bg-destructive`, `text-success`, `text-warning` (State)
- `border-border`, `ring-ring` (Borders + Focus-Rings)

**Immer Tailwind-Klassen nutzen, nie hardcoded Hex.**

## 🔤 Typography

- **Font**: System-Font-Stack (`ui-sans-serif`, `system-ui`, `-apple-system`, `BlinkMacSystemFont`, `"Segoe UI"`, `Roboto`, `"Helvetica Neue"`, `Arial`, `sans-serif`)
- **Vorteil**: 0 KB Download, passt sich OS an (San Francisco / Segoe UI / Roboto)
- **Skala**: Tailwind-Default (`text-xs` 12px → `text-9xl` 128px)
- **Code-Font**: `ui-monospace, "SF Mono", Menlo, Consolas, monospace`

```css
--font-sans: ui-sans-serif, system-ui, ...;
--font-mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
```

## 🎯 Icon-System

- **Material Symbols Outlined** (Variable Font via Google Fonts)
- 1 HTTP-Request, 2500+ Icons, fill/wght/grad/opsz Achsen steuerbar
- Font-Import in `index.html`

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined" rel="stylesheet" />
```

**Verwendung**:
```tsx
<span className="material-symbols-outlined">add_location</span>
```

**Subcategory-Icons** (Map-Pins):
- `agriculture` → LANDWIRTSCHAFT
- `carpenter` → HANDWERK
- `apartment` → HAUSVERWALTUNG
- `handyman` → DIENSTLEISTUNG
- `restaurant` → GASTRO
- `medical_services` → GESUNDHEIT
- `school` → BILDUNG
- `more_horiz` → SONSTIGE

## 📐 Spacing

- **M3 4dp-Grid** via Tailwind-Default
- Skala: `0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24` (= 0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96 px)

## 🔘 Radius

- `--radius: 0.5rem` (default)
- `radius-sm: calc(var(--radius) - 4px)` ≈ 4px
- `radius-md: calc(var(--radius) - 2px)` ≈ 6px
- `radius-lg: var(--radius)` = 8px

**In Tailwind**: `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-full`

## 🌗 Theme-Strategie

- **Light/Dark/System** (3-State) via `next-themes` (lokal-persistent in `localStorage`)
- **Default**: `system` (folgt OS-Preference)
- **Toggle**: Klick auf Theme-Toggle cyclet: Light → Dark → System → Light
- **CSS**: `class` (light/dark) auf `<html>`, `data-theme="..."` nicht genutzt (next-themes-Default)
- **Brand-Switch**: separate `data-brand="emerald"` auf `<html>`, kombiniert mit `class="dark"` möglich

```tsx
import { ThemeProvider, ThemeToggle, BrandToggle } from './components';

<ThemeProvider defaultTheme="system" enableSystem>
  <App />
  <ThemeToggle />
  <BrandToggle />
</ThemeProvider>
```

## 📦 Komponenten-Bibliothek

- **Source**: shadcn/ui (manuell kopiert, nicht Package-Dependency)
- **Location**: `src/components/ui/`
- **Barrel-Export**: `import { Button, Card, ... } from '@/components/ui'`
- **Manifest**: `src/components/registry.ts` (Pfad, Variants, Sizes, Props je Komponente)
- **Stories**: `src/stories/*.stories.tsx` (Storybook-compatible)

Aktuelle Komponenten:
- **Button** (6 variants × 4 sizes)
- **Card** + Header/Title/Description/Content/Footer
- **Input** + **Label**
- **Skeleton** (Loading)
- **Badge** (5 variants)
- **Toaster** (Sonner)
- **ErrorBoundary**, **PageTransition**, **SkipToContent**
- **MapView**, **PinLayer**, **UserLocationMarker** (MapLibre)
- **AppShell**, **ThemeProvider**, **ThemeToggle**, **BrandToggle**

## 🎬 Animation-Patterns

| Pattern | Tool | Beispiel |
|---------|------|----------|
| Page-Transition | Framer Motion `AnimatePresence` | Fade+Slide bei Route-Wechsel |
| Stagger-List | `motion.div` mit `staggerChildren` | Discover-Sidebar |
| Layout-Reorder | `motion.div layout` | Filter-Ergebnisse sortieren |
| Spring-Hover | `whileHover={{ scale: 1.03 }}` | Buttons, Cards |
| Modal/Drawer | `AnimatePresence` + `motion.aside` | Detail-Drawer |
| Skeleton-Loader | shadcn `Skeleton` + `animate-pulse` | API-Loading |
| Toast | shadcn `Sonner` | Action-Confirmations |
| Bottom-Sheet | spring-animation `height` | Mobile Discover |
| Pin-Pop | spring-Physics | Map-Pin-Insert |
| User-Pulse | CSS `@keyframes pulse` 2s | User-Location-Indicator |

**Default spring config**: `{ stiffness: 300, damping: 30 }`

## ♿ Accessibility (WCAG 2.1 AA)

- **SkipToContent-Link** (WCAG 2.4.1)
- **`role="banner"`** auf Header, **`role="aria-label`** auf Nav
- **`focus-visible:ring-2 ring-ring`** auf allen interaktiven Elementen
- **`<main id="main-content" tabIndex={-1}>`** als Anker für Skip-Link
- **aria-labels** auf allen Icon-Buttons
- **axe-core** Tests für 3 Pages (0 violations)
- **Color-Contrast** ≥ 4.5:1 (M3-Token-generiert, axe-core prüft)

## 📏 Verzeichnis-Konventionen

```
apps/webapp/src/
├── components/
│   ├── ui/           # shadcn-Komponenten (Button, Card, Input, ...)
│   ├── theme/        # ThemeProvider + Theme-Toggles
│   ├── layout/       # AppShell
│   ├── map/          # MapLibre-Komponenten
│   ├── ErrorBoundary.tsx
│   ├── PageTransition.tsx
│   ├── SkipToContent.tsx
│   ├── registry.ts   # Komponenten-Manifest
│   └── ui/index.ts   # Barrel-Export
├── pages/            # Route-Pages
│   ├── auth/         # SignIn, SignUp
│   ├── onboarding/   # Wizard
│   ├── discover/     # Map-Discovery
│   ├── groups/       # Group-Detail
│   ├── products/     # Product-Detail
│   ├── me/           # Profile
│   └── LandingPage.tsx
├── lib/              # Utilities (api, auth, cn)
├── i18n/             # i18next config + locales
├── theme/            # tokens.json + tokens.css + forest/emerald
│   ├── tokens.json   # ← SINGLE SOURCE OF TRUTH
│   ├── tokens.css    # generiert aus tokens.json
│   ├── forest.css    # generiert (Forest-Brand)
│   ├── emerald.css   # generiert (Emerald-Brand)
│   ├── fonts.css     # Material Symbols
│   └── index.css     # Tailwind + Imports
├── stories/          # Storybook-Stories
├── router.tsx        # Routes
└── main.tsx          # Entry
```

**Stabil**: Pfade nicht umbenennen, immer `index.ts` Barrel-Export nutzen.

## 🔄 Token-Migration-Workflow

Wenn du eine Farbe änderst:

1. Update `src/theme/tokens.json` (Hex + HSL + role)
2. Update `src/theme/tokens.css` (für light/dark surface-Tokens)
3. Update `src/theme/forest.css` (für primary + brand-Tokens)
4. Update `src/theme/emerald.css` (für alt-brand)
5. Build testen: `pnpm --filter @wirtschaft/webapp build`
6. (Optional) Stories anpassen wenn visuelle Änderung sichtbar

**`tokens.css` / `forest.css` / `emerald.css` sind generierte Artefakte** — die Werte müssen synchron zu `tokens.json` sein. Bei Drift: `tokens.json` ist Wahrheit.

## 📚 Externe Referenzen

- [Material Design 3 (M3) Color System](https://m3.material.io/styles/color/system)
- [shadcn/ui Komponenten-Quelle](https://ui.shadcn.com/docs/components)
- [Tailwind CSS v3](https://v3.tailwindcss.com/)
- [Framer Motion](https://motion.dev/)
- [Material Symbols](https://fonts.google.com/icons)
- [next-themes](https://github.com/pacocoursey/next-themes)
- [axe-core A11y Rules](https://github.com/dequelabs/axe-core/blob/develop/doc/rules.md)
