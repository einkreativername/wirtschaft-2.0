# Welle 4 Plan 04: shadcn/ui + Design-Tokens + i18n + Material Symbols

> **Status:** ✅ DONE (MVP Phase 1, Commits `8c4e48a3`, `361ada58`) | **Repo:** wirtschaft-2.0/apps/webapp | **Aufwand:** 1.5 Tage
> **Spec:** `docs/superpowers/specs/2026-07-23--wirtschaft-2.0-mvp-ui-design.md` (Design-Token-System-Section)
> **Plan-Refresh:** 2026-07-24 — alte Multi-Repo-Version (`*.old.md`) archiviert. Jetzt Material Symbols Outlined (NICHT Lucide-React, NICHT Material Symbols Rounded).

## Goal

UI-Primitives (shadcn-Pattern manually copied), Design-Tokens (M3 light + dark + 2 Brands), i18n (de + en), **Material Symbols Outlined** als Icon-System, Theme/Brand-Toggle, Komponenten-Manifest (registry.ts), Storybook-light (stories/*.stories.tsx).

## Architektur (Ist-Stand)

```
apps/webapp/src/
├── components/
│   ├── ui/                            # shadcn-Primitives (manually copied)
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── input.tsx
│   │   ├── label.tsx
│   │   ├── badge.tsx
│   │   ├── skeleton.tsx
│   │   ├── sonner.tsx
│   │   ├── index.ts                   # Barrel-Export
│   │   └── __tests__/ui.test.tsx
│   ├── registry.ts                    # Komponenten-Manifest (17 Einträge)
│   ├── icons.tsx                      # Material-Symbols-Wrapper
│   ├── theme/
│   │   ├── ThemeProvider.tsx          # next-themes + Brand
│   │   ├── ThemeToggle.tsx            # light/dark/system
│   │   ├── BrandToggle.tsx            # forest/emerald
│   │   └── __tests__/toggles.test.tsx
│   └── stories/                       # Storybook-light
│       ├── Button.stories.tsx
│       ├── Badge.stories.tsx
│       ├── Card.stories.tsx
│       ├── Input.stories.tsx
│       └── storybook.d.ts
├── theme/
│   ├── tokens.json                    # 38 Tokens: Light + Dark + Forest + Emerald
│   ├── tokens.css                     # GENERATED FROM tokens.json
│   ├── forest.css                     # data-brand="forest" Override
│   ├── emerald.css                    # data-brand="emerald" Override
│   ├── fonts.css                      # System-Fonts only
│   ├── index.css                      # @tailwind base/components/utilities
│   └── README.md                      # Token-Convention für Contributor
├── i18n/
│   ├── config.ts                      # i18next-Init
│   ├── locales/
│   │   ├── de/common.json             # Deutsche Übersetzungen
│   │   └── en/common.json             # Englische Übersetzungen
│   └── __tests__/config.test.ts
├── tailwind.config.ts                 # M3-Tokens via rgb(var(--token) / <alpha-value>)
└── DESIGN.md                          # 215 Zeilen, Token-Convention
```

## Task 1: Design-Tokens ✅ DONE (Commit `361ada58`)

**Files:**
- `apps/webapp/src/theme/tokens.json` (38 Tokens, Source of Truth)
- `apps/webapp/src/theme/tokens.css` (GENERATED — nicht manuell editieren)
- `apps/webapp/src/theme/forest.css` (`[data-brand="forest"]` Override)
- `apps/webapp/src/theme/emerald.css` (`[data-brand="emerald"]` Override)
- `apps/webapp/src/theme/fonts.css` (System-Fonts)
- `apps/webapp/src/theme/index.css` (entry)
- `apps/webapp/src/theme/README.md` (Token-Convention)
- `scripts/sync-tokens.mjs` (Drift-Detection)
- `apps/webapp/DESIGN.md` (215 Zeilen)

**tokens.json (Ist-Stand, gekürzt):**
```json
{
  "$schema": "./tokens.schema.json",
  "light": {
    "primary": { "value": "#347356", "hsl": "hsl(155, 38%, 33%)", "role": "primary", "cssVar": "--primary" },
    "primary-foreground": { "value": "#FFFFFF", "hsl": "hsl(0, 0%, 100%)", "role": "primary-fg", "cssVar": "--primary-foreground" },
    "background": { "value": "#FDFCF7", "hsl": "hsl(60, 30%, 98%)", "role": "bg", "cssVar": "--background" },
    "foreground": { "value": "#1B1B19", "hsl": "hsl(60, 5%, 10%)", "role": "fg", "cssVar": "--foreground" },
    "muted": { "value": "#E1E3DB", "hsl": "hsl(80, 10%, 87%)", "role": "muted", "cssVar": "--muted" },
    "muted-foreground": { "value": "#767971", "hsl": "hsl(80, 4%, 45%)", "role": "muted-fg", "cssVar": "--muted-foreground" },
    "border": { "value": "#DCDDD3", "hsl": "hsl(70, 10%, 85%)", "role": "border", "cssVar": "--border" },
    "ring": { "value": "#347356", "hsl": "hsl(155, 38%, 33%)", "role": "ring", "cssVar": "--ring" }
  },
  "dark": { /* analog, dunklere Werte */ },
  "forest": { /* primary: #347356 */ },
  "emerald": { /* primary: #059669 */ }
}
```

**Token-Konvention (aus DESIGN.md):**
- **Hex** (Source): Menschen-lesbar, Design-Tools-kompatibel
- **HSL** (für Tailwind): `hsl(var(--primary) / <alpha-value>)` in tailwind.config
- **CSS-Var** (für Components): `var(--primary)`, `var(--primary-foreground)`
- **Role** (semantisch): primary, primary-fg, bg, fg, muted, muted-fg, border, ring
- **NIEMALS Hardcode-Hex in Komponenten** — immer `bg-primary`, `text-foreground`, etc.

**Drift-Detection (sync-tokens.mjs):**
```bash
# Verifiziert dass tokens.css, forest.css, emerald.css mit tokens.json konsistent sind
node scripts/sync-tokens.mjs
# Exit 0 = synced, Exit 1 = drift
```

## Task 2: shadcn/ui-Primitives ✅ DONE (Commit `d05a0eb0`)

**Files:** `apps/webapp/src/components/ui/`

**button.tsx (Ist-Stand, gekürzt):**
```typescript
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 rounded-md px-3',
        lg: 'h-11 rounded-md px-8',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  }
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  }
);
Button.displayName = 'Button';
```

**Alle 7 Primitives (DONE):**
- `button.tsx` (5 Variants × 4 Sizes)
- `card.tsx` (Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter)
- `input.tsx` (forwardedRef, focus-visible ring)
- `label.tsx` (Radix-Primitive)
- `badge.tsx` (4 Variants: default/secondary/destructive/outline)
- `skeleton.tsx` (animate-pulse)
- `sonner.tsx` (Toaster-Mount)

**Tests:** 3 Tests in `__tests__/ui.test.tsx` (axe-core grün auf Button/Card/Input, default + custom-className + click)

## Task 3: Komponenten-Manifest ✅ DONE (Commit `361ada58`)

**Files:**
- `apps/webapp/src/components/registry.ts` (17 Einträge)

**registry.ts (Ist-Stand, gekürzt):**
```typescript
export interface ComponentEntry {
  name: string;
  path: string;
  category: 'ui' | 'layout' | 'map' | 'theme' | 'feature';
  description: string;
  variants?: string[];
  sizes?: string[];
  props?: Record<string, string>;
  dependencies?: string[];
  usedIn?: string[];
}

export const componentRegistry: ComponentEntry[] = [
  {
    name: 'Button',
    path: 'components/ui/button.tsx',
    category: 'ui',
    description: 'Standard-Button mit CVA-Variants',
    variants: ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link'],
    sizes: ['default', 'sm', 'lg', 'icon'],
    props: { variant: '...', size: '...', asChild: 'boolean' },
    dependencies: ['@radix-ui/react-slot', 'class-variance-authority'],
    usedIn: ['LandingPage', 'SignIn', 'SignUp', 'OnboardingWizard', 'DiscoverPage', 'GroupDetail', 'ProductDetail', 'ProfilePage', 'AddToCartButton'],
  },
  // ... 16 weitere (Card, Input, Label, Badge, Skeleton, Sonner, ThemeProvider, ThemeToggle, BrandToggle, AppShell, MapView, PinLayer, UserLocationMarker, CookieConsent, BetaBanner, ErrorBoundary)
];
```

**Helper-Functions:**
```typescript
export function getComponentByName(name: string): ComponentEntry | undefined;
export function getComponentsByCategory(category: string): ComponentEntry[];
export function getAllComponentNames(): string[];
```

**Verwendung:** `pnpm registry:check` (geplant) — verifiziert dass alle `usedIn`-Pfade existieren

## Task 4: Storybook-light ✅ DONE (Commit `361ada58`)

**Files:** `apps/webapp/src/stories/`

**Beispiel: Button.stories.tsx:**
```typescript
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '@/components/ui/button';

const meta: Meta<typeof Button> = {
  title: 'UI/Button',
  component: Button,
  tags: ['autodocs'],
};
export default meta;

type Story = StoryObj<typeof Button>;

export const Default: Story = { args: { children: 'Button' } };
export const Destructive: Story = { args: { variant: 'destructive', children: 'Löschen' } };
export const Outline: Story = { args: { variant: 'outline', children: 'Abbrechen' } };
export const Ghost: Story = { args: { variant: 'ghost', children: 'Mehr' } };
export const Link: Story = { args: { variant: 'link', children: 'Mehr erfahren' } };
export const Small: Story = { args: { size: 'sm', children: 'Klein' } };
export const Large: Story = { args: { size: 'lg', children: 'Groß' } };
export const Icon: Story = { args: { size: 'icon', children: '×' } };
```

**Hinweis:** Echtes Storybook ist NICHT installiert. `storybook.d.ts` ist ambient-Type-only, damit `import { Meta, StoryObj } from '@storybook/react'` ohne Dependency compiliert. Pattern dient als Doku + Vertrags-Spec für Komponenten.

## Task 5: i18n ✅ DONE (Commit `8c4e48a3`)

**Files:**
- `apps/webapp/src/i18n/config.ts` (i18next-Init)
- `apps/webapp/src/i18n/locales/de/common.json`
- `apps/webapp/src/i18n/locales/en/common.json`
- `apps/webapp/src/i18n/__tests__/config.test.ts`

**config.ts (Ist-Stand, gekürzt):**
```typescript
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import de from './locales/de/common.json';
import en from './locales/en/common.json';

const stored = localStorage.getItem('wirtschaft-lang');

i18n.use(initReactI18next).init({
  resources: { de: { translation: de }, en: { translation: en } },
  lng: stored || 'de',
  fallbackLng: 'de',
  interpolation: { escapeValue: false },
});

export { i18n };
```

**common.json (Ist-Stand, Struktur):**
```json
{
  "common": {
    "appName": "WIRtschaft",
    "loading": "Wird geladen…",
    "error": "Ein Fehler ist aufgetreten",
    "retry": "Erneut versuchen"
  },
  "auth": {
    "signin": "Anmelden",
    "signup": "Registrieren",
    "signout": "Abmelden",
    "email": "E-Mail",
    "password": "Passwort",
    "displayName": "Anzeigename"
  },
  "discover": {
    "title": "Entdecken",
    "search": "Suchen",
    "filter": "Filter",
    "sort": "Sortieren",
    "radius": "Umkreis",
    "noResults": "Keine Ergebnisse"
  },
  "product": {
    "addToCart": "In den Warenkorb",
    "details": "Details",
    "producer": "Erzeuger"
  },
  "group": {
    "members": "Mitglieder",
    "join": "Beitreten",
    "leave": "Verlassen"
  },
  "profile": {
    "title": "Mein Profil",
    "groups": "Meine Gruppen"
  },
  "onboarding": {
    "welcome": "Willkommen bei WIRtschaft",
    "step1": "Wähle deine Rolle",
    "step2": "Wähle eine Unterkategorie",
    "step3": "Erstelle deine erste Gruppe"
  }
}
```

**Test:** 1 Test in `__tests__/config.test.ts` (default language + fallback)

## Task 6: Material Symbols Outlined (statt Lucide/Material-Symbols-Rounded) ✅ DONE

**Files:**
- `apps/webapp/index.html` (Font-Preload)
- `apps/webapp/src/components/icons.tsx` (Wrapper)

**Wichtige Entscheidung (Plan-Refresh):**
- ❌ **NICHT** `lucide-react` (Bundle-Bloat, kein M3-Alignment)
- ❌ **NICHT** `Material Symbols Rounded` (war im alten Plan, jetzt verworfen)
- ✅ **JA** `Material Symbols Outlined` (Google Fonts variable, M3-konform)

**index.html (Ist-Stand):**
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block" rel="stylesheet">
```

**icons.tsx (Ist-Stand, gekürzt):**
```typescript
import { type HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

type IconName =
  | 'home' | 'search' | 'shopping_cart' | 'person' | 'favorite' | 'settings'
  | 'menu' | 'close' | 'add' | 'remove' | 'edit' | 'delete' | 'check'
  | 'chevron_right' | 'chevron_left' | 'arrow_back' | 'arrow_forward'
  | 'mail' | 'lock' | 'logout' | 'login' | 'download' | 'location_on' | 'map'
  | 'star' | 'send' | 'warning' | 'error' | 'info' | 'help' | 'check_circle'
  | 'dark_mode' | 'light_mode' | 'eco' | 'storefront' | 'agriculture'
  | 'park' | 'business' | 'groups' | 'inventory_2' | 'cookie' | 'campaign'
  | (string & {});

export interface IconProps extends HTMLAttributes<HTMLSpanElement> {
  name: IconName;
  filled?: boolean;
  size?: number;
  opsz?: 20 | 24 | 40 | 48;
  wght?: 100 | 200 | 300 | 400 | 500 | 600 | 700;
}

export function Icon({ name, filled = false, size = 24, opsz = 24, wght = 400, className, style, ...rest }: IconProps) {
  return (
    <span
      className={cn('material-symbols-outlined', filled && 'filled', className)}
      style={{
        fontSize: `${size}px`,
        fontVariationSettings: `'opsz' ${opsz}, 'wght' ${wght}, 'FILL' ${filled ? 1 : 0}, 'GRAD' 0`,
        ...style,
      }}
      aria-hidden="true"
      {...rest}
    >
      {name}
    </span>
  );
}
```

**Verwendung:**
```typescript
// Statt: import { ShoppingCart } from 'lucide-react'; <ShoppingCart />
import { Icon } from '@/components/icons';
<Icon name="shopping_cart" size={20} />
```

## Task 7: Theme-Provider + Toggles ✅ DONE (Commit `8c4e48a3`)

**Files:**
- `apps/webapp/src/components/theme/ThemeProvider.tsx`
- `apps/webapp/src/components/theme/ThemeToggle.tsx`
- `apps/webapp/src/components/theme/BrandToggle.tsx`

**ThemeProvider.tsx (Ist-Stand, gekürzt):**
```typescript
import { ThemeProvider as NextThemesProvider } from 'next-themes';
import type { ReactNode } from 'react';

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      storageKey="wirtschaft-theme"
    >
      {children}
    </NextThemesProvider>
  );
}
```

**BrandToggle (A/B-Test-Ready):**
- `data-brand="forest"` (Default): primary = #347356
- `data-brand="emerald"`: primary = #059669
- localStorage `wirtschaft-brand`
- Button im Header: 1-Klick-Switch (mit Toast-Confirmation "Forest" / "Emerald")

## Definition of Done (alle DONE ✅)

- [x] Design-Tokens (38 Tokens, light + dark + 2 brands, Hex+HSL+role+CSS-Var)
- [x] shadcn/ui 7 Primitives (manually copied, CVA-basiert)
- [x] Komponenten-Manifest in `registry.ts` (17 Einträge)
- [x] Storybook-light (4 stories, ambient type)
- [x] sync-tokens.mjs (Drift-Detection)
- [x] i18n (de + en, ~30 Keys)
- [x] Material Symbols Outlined (NICHT Lucide, NICHT Rounded)
- [x] Theme-Provider (light/dark/system via next-themes)
- [x] Brand-Toggle (forest/emerald via data-brand)
- [x] Hardcode-Hex cleanup in BrandToggle
- [x] 3 Tests für ui.tsx (axe + basic-render)
- [x] 1 Test für i18n-config
- [x] Quality-Gates: 188 Tests grün, typecheck + lint + build PASSED

## Backlog-Reference

- `docs/superpowers/issues/backlog-addendum.md`:
  - Welle 4-04: alle Subtasks DONE in MVP Phase 1 (Commits `8c4e48a3`, `361ada58`)
  - Welle 1 Plan 04 (API-Helpers Zod+rateLimiter) — DONE
