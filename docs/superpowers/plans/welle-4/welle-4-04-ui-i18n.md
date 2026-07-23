# Welle 4 Plan 04: shadcn-UI + Design-Tokens + i18n

> **Status:** Rev1 (2026-07-23) | **Repo:** wirtschaft-webapp | **Aufwand:** 1.5 + 0.5 Tage (Material-Symbols-Migration)
> **Spec:** `docs/superpowers/specs/welle-4/README.md`
> **Quelle:** dev.digital-dorf.de-Evaluation — Material Symbols Rounded statt Lucide; beide Primaries (#347356 + #059669) als Token

## Goal

UI-Primitives (shadcn-Pattern), Design-Tokens (M3 light + dark, **beide Primaries**), i18n (de + en), und **Material Symbols Rounded** als Icon-System bereit.

## Architecture

```
src/components/ui/         # shadcn-Primitives (Button, Card, Input, ...)
src/styles/
├── tokens-light.json     # M3-Tokens (BEIDE Primaries, Typo, Spacing)
├── tokens-dark.json
├── globals.css            # Tailwind-Imports + CSS-Vars + Material-Symbols-Font
src/lib/i18n.ts            # i18next-Setup
src/components/icons/      # Material-Symbols-Rounded-Wrapper
├── Icon.tsx               # <Icon name="cart" />
src/i18n/
├── de.json               # Deutsche Übersetzungen
└── en.json               # Englische Übersetzungen
```

**Wichtige Entscheidung (Rev1):** Statt Lucide-React setzen wir **Google Material Symbols Rounded** ein (gleicher Pattern wie dev.digital-dorf.de). Vorteile: variable Font (opsz/wght/FILL/GRAD), M3-Integration, riesige Icon-Bibliothek, kein Bundle-Bloat.

## Task 0: Material Symbols Rounded (Font + Icon-Wrapper)

**Files:**
- Modify: `index.html` (Material-Symbols-Font-Link)
- Create: `src/components/icons/Icon.tsx`
- Create: `src/components/icons/__tests__/Icon.test.tsx`

**index.html (Font-Preload + Stylesheet):**
```html
<head>
  <!-- Material Symbols Rounded — variable Font -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block" rel="stylesheet">
  <!-- Plus Brand- und Plain-Font (z.B. Jakarta + Inter) -->
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
</head>
```

**globals.css (Material Symbols Defaults):**
```css
@layer base {
  .material-symbols-rounded {
    font-family: 'Material Symbols Rounded';
    font-weight: normal;
    font-style: normal;
    font-size: 24px;
    line-height: 1;
    letter-spacing: normal;
    text-transform: none;
    display: inline-block;
    white-space: nowrap;
    word-wrap: normal;
    direction: ltr;
    -webkit-font-feature-settings: 'liga';
    -webkit-font-smoothing: antialiased;
    font-variation-settings:
      'opsz' 24,
      'wght' 400,
      'FILL' 0,
      'GRAD' 0;
  }

  /* Filled-Variante für aktiv-states */
  .material-symbols-rounded.filled {
    font-variation-settings:
      'opsz' 24,
      'wght' 500,
      'FILL' 1,
      'GRAD' 0;
  }
}
```

**Icon.tsx (Wrapper-Komponente):**
```typescript
import { type HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

type MaterialSymbolName =
  | 'home' | 'search' | 'shopping_cart' | 'person' | 'favorite'
  | 'settings' | 'menu' | 'close' | 'add' | 'remove'
  | 'edit' | 'delete' | 'check' | 'chevron_right' | 'chevron_left'
  | 'arrow_back' | 'arrow_forward' | 'mail' | 'lock' | 'visibility'
  | 'visibility_off' | 'logout' | 'download' | 'cloud_off' | 'wifi_off'
  | 'storefront' | 'agriculture' | 'eco' | 'location_on' | 'schedule'
  | 'account_circle' | 'verified' | 'campaign' | 'analytics' | 'group'
  | 'inventory_2' | 'pending' | 'check_circle' | 'warning' | 'error'
  | 'help' | 'info' | 'star' | 'thumb_up' | 'send' | 'cookie'
  | 'science' | 'map' | 'satellite' | 'park' | 'business'
  | 'login' | 'logout' | 'translate' | 'dark_mode' | 'light_mode'
  | (string & {}); // escape-hatch für Custom-Icons

export interface IconProps extends HTMLAttributes<HTMLSpanElement> {
  name: MaterialSymbolName;
  filled?: boolean;
  size?: number; // in px, default 24
  /** Optical-size axis: 20 | 24 | 40 | 48 (M3-Token) */
  opsz?: 20 | 24 | 40 | 48;
  /** Weight axis: 100..700 (M3-Token) */
  wght?: 100 | 200 | 300 | 400 | 500 | 600 | 700;
}

export function Icon({
  name,
  filled = false,
  size = 24,
  opsz = 24,
  wght = 400,
  className,
  style,
  ...rest
}: IconProps) {
  return (
    <span
      className={cn('material-symbols-rounded', filled && 'filled', className)}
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

**Tests:**
- Rendert span mit `material-symbols-rounded` class
- Setzt font-variation-settings korrekt (opsz, wght, FILL)
- `filled` toggled FILL-Achse
- Custom className wird gemerged
- size-Prop überschreibt font-size

**Verwendung (im Code):**
```typescript
// Statt: import { ShoppingCart } from 'lucide-react'; <ShoppingCart className="h-5 w-5" />
// Jetzt:
import { Icon } from '@/components/icons/Icon';
<Icon name="shopping_cart" size={20} />
```

## Task 1: shadcn-UI-Primitives

**Files:**
- Create: `src/components/ui/button.tsx`
- Create: `src/components/ui/card.tsx`
- Create: `src/components/ui/input.tsx`
- Create: `src/components/ui/label.tsx`
- Create: `src/components/ui/dialog.tsx`
- Create: `src/components/ui/dropdown-menu.tsx`
- Create: `src/components/ui/toast.tsx`
- Create: `src/components/ui/avatar.tsx`
- Create: `src/components/ui/badge.tsx`
- Tests pro Primitive

**button.tsx (Skizze — Standard-shadcn-Pattern):**
```typescript
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-fg hover:bg-primary/90',
        destructive: 'bg-red-500 text-white hover:bg-red-600',
        outline: 'border border-gray-300 bg-white hover:bg-gray-50',
        secondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200',
        ghost: 'hover:bg-gray-100',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-12 rounded-md px-8',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  }
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button className={cn(buttonVariants({ variant, size }), className)} ref={ref} {...props} />
  )
);
Button.displayName = 'Button';
```

**card.tsx, input.tsx, dialog.tsx, ...** analog shadcn-Pattern.

**Tests (pro Primitive):**
- Renders with default variant
- Renders with custom className
- Handles user events (onClick)
- Forwards ref
- Disabled state

## Task 2: Design-Tokens (M3 light + dark)

**Files:**
- Create: `src/styles/tokens-light.json`
- Create: `src/styles/tokens-dark.json`
- Create: `src/styles/tokens-build.ts` (Style-Dictionary-Build)

**tokens-light.json (Skizze — M3-konform, BEIDE Primaries als Token):**
```json
{
  "color": {
    "primary": "52 115 86",                  /* #347356 — planned Default (dunkler, gehoben) */
    "primary-alt": "5 150 105",              /* #059669 — 1.0-emerald (Fallback / A/B) */
    "on-primary": "255 255 255",
    "primary-container": "218 240 226",      /* abgeleitet aus #347356 */
    "on-primary-container": "13 55 36",
    "primary-container-alt": "209 250 229",  /* abgeleitet aus #059669 */
    "on-primary-container-alt": "6 78 59",
    "secondary": "82 96 86",
    "on-secondary": "255 255 255",
    "surface": "253 252 247",
    "on-surface": "27 27 25",
    "surface-variant": "225 227 219",
    "outline": "118 121 113",
    "error": "179 38 30",
    "on-error": "255 255 255"
  },
  "font": {
    "brand": "Plus Jakarta Sans",
    "plain": "Inter",
    "icon": "Material Symbols Rounded"
  },
  "radius": {
    "sm": "4px",
    "md": "8px",
    "lg": "16px",
    "xl": "28px"
  },
  "spacing": {
    "xs": "4px",
    "sm": "8px",
    "md": "16px",
    "lg": "24px",
    "xl": "32px"
  }
}
```

**Primary-Color-Entscheidung (Rev1):** Default ist **`#347356` (52 115 86)**, weil
- konsistent mit dem 1.0-Backend-Brand-Eindruck
- 1.0-Web nutzt im Dashboard/Datensatz-Ansichten dunklere Grüntöne
- höhere Kontrast-Werte gegen weißen Hintergrund (WCAG-AA)

**`#059669` (1.0-emerald)** bleibt als `primary-alt` Token erhalten für:
- A/B-Tests (User-Preference, falls Marketing-Team wechseln will)
- Feature-Flags (per Tenant, falls Multi-Brand-Mandanten kommen)
- 1.0-Migration-Phase (falls Cutover kurzzeitig beide Brand-Identitäten zeigen soll)

**tokens-dark.json** (analog mit dark-Werten).

**globals.css (Erweiterung):**
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    /* Primary: #347356 (default), Alt: #059669 (1.0-emerald) */
    --color-primary: 52 115 86;
    --color-primary-fg: 255 255 255;
    --color-primary-container: 218 240 226;
    --color-on-primary-container: 13 55 36;
    --color-primary-alt: 5 150 105;
    --color-primary-alt-fg: 255 255 255;
    --color-primary-container-alt: 209 250 229;
    --color-on-primary-container-alt: 6 78 59;
    --color-surface: 253 252 247;
    --color-on-surface: 27 27 25;
    /* ... weitere */
  }
  .dark {
    --color-primary: 70 145 110;             /* #46916E — primary in dark */
    --color-primary-alt: 16 185 129;         /* #10B981 — primary-alt in dark (heller für Kontrast) */
    --color-surface: 27 27 25;
    --color-on-surface: 253 252 247;
  }
}
```

**tailwind.config.js (Erweiterung):**
```javascript
const lightTokens = require('./src/styles/tokens-light.json');
const darkTokens = require('./src/styles/tokens-dark.json');

module.exports = {
  theme: {
    extend: {
      colors: {
        primary: 'rgb(var(--color-primary) / <alpha-value>)',
        'primary-fg': 'rgb(var(--color-primary-fg) / <alpha-value>)',
        'primary-container': 'rgb(var(--color-primary-container) / <alpha-value>)',
        'on-primary-container': 'rgb(var(--color-on-primary-container) / <alpha-value>)',
        'primary-alt': 'rgb(var(--color-primary-alt) / <alpha-value>)',
        'primary-alt-fg': 'rgb(var(--color-primary-alt-fg) / <alpha-value>)',
        'primary-container-alt': 'rgb(var(--color-primary-container-alt) / <alpha-value>)',
        'on-primary-container-alt': 'rgb(var(--color-on-primary-container-alt) / <alpha-value>)',
        surface: 'rgb(var(--color-surface) / <alpha-value>)',
        'on-surface': 'rgb(var(--color-on-surface) / <alpha-value>)',
        // ... weitere
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        brand: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        icon: ['"Material Symbols Rounded"'],
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
```

**Verwendung beider Primaries:**
- Default: `bg-primary text-primary-fg` → nutzt `#347356`
- Alt (1.0-emerald): `bg-primary-alt text-primary-alt-fg` → nutzt `#059669`
- Theme-Switch via CSS-Vars (Dark-Mode-Toggle tauscht `--color-primary`)

## Task 3: i18n-Setup

**Files:**
- Create: `src/lib/i18n.ts`
- Create: `src/i18n/de.json`
- Create: `src/i18n/en.json`
- Create: `src/lib/__tests__/i18n.test.ts`

**i18n.ts:**
```typescript
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import de from '../i18n/de.json';
import en from '../i18n/en.json';

i18n
  .use(initReactI18next)
  .init({
    resources: { de: { translation: de }, en: { translation: en } },
    lng: localStorage.getItem('wirtschaft.lang') || 'de',
    fallbackLng: 'de',
    interpolation: { escapeValue: false },
  });

export { i18n };
```

**de.json (Skizze):**
```json
{
  "auth": {
    "signin": "Anmelden",
    "signup": "Registrieren",
    "email": "E-Mail",
    "password": "Passwort",
    "logout": "Abmelden",
    "welcome": "Willkommen bei WIRtschaft"
  },
  "nav": {
    "home": "Start",
    "search": "Suche",
    "cart": "Warenkorb",
    "profile": "Profil",
    "products": "Produkte",
    "orders": "Bestellungen"
  },
  "consumer": {
    "findProducts": "Produkte finden",
    "nearYou": "In deiner Nähe (50 km)",
    "addToCart": "In den Warenkorb",
    "checkout": "Zur Kasse"
  },
  "producer": {
    "dashboard": "Dashboard",
    "myProducts": "Meine Produkte",
    "myOffers": "Meine Angebote",
    "myOrders": "Meine Bestellungen",
    "pickupLocations": "Abholstandorte"
  },
  "errors": {
    "networkError": "Netzwerkfehler. Bitte versuche es erneut.",
    "unauthorized": "Bitte melde dich an.",
    "forbidden": "Du hast keine Berechtigung."
  }
}
```

**Tests:**
- i18n initialized with default language
- Language switch works
- Translation keys resolve correctly
- Fallback to 'de' if key missing

## Task 4: PWA-Komponenten

**Files:**
- Create: `src/components/pwa/InstallPrompt.tsx`
- Create: `src/components/pwa/OfflineIndicator.tsx`
- Create: `src/components/pwa/UpdatePrompt.tsx`

**InstallPrompt.tsx (Skizze):**
```typescript
import { useEffect, useState } from 'react';
import { Button } from '../ui/button';
import { Icon } from '../icons/Icon';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallPrompt() {
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!event || dismissed) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 md:left-auto md:right-4 md:bottom-4 md:w-80 bg-white border rounded-lg shadow-lg p-4 z-50">
      <div className="flex items-start gap-3">
        <Icon name="download" size={20} className="text-primary mt-0.5" />
        <div className="flex-1">
          <h3 className="font-semibold">WIRtschaft installieren</h3>
          <p className="text-sm text-gray-600 mt-1">
            Füge WIRtschaft zu deinem Startbildschirm hinzu.
          </p>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setDismissed(true)}>
          <Icon name="close" size={16} />
        </Button>
      </div>
      <Button className="w-full mt-3" onClick={async () => {
        await event.prompt();
        const { outcome } = await event.userChoice;
        if (outcome === 'accepted') setEvent(null);
      }}>
        Installieren
      </Button>
    </div>
  );
}
```

**OfflineIndicator.tsx (Skizze):**
```typescript
import { useEffect, useState } from 'react';
import { Icon } from '../icons/Icon';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;
  return (
    <div className="fixed top-0 left-0 right-0 bg-yellow-500 text-white text-center py-1 text-sm z-50">
      <Icon name="wifi_off" size={16} className="inline mr-1" />
      Du bist offline. Einige Funktionen sind eingeschränkt.
    </div>
  );
}
```

**Tests:**
- InstallPrompt: shows when event fires
- InstallPrompt: dismissed = hidden
- OfflineIndicator: shows when offline event fires
- OfflineIndicator: hides when online

## Definition of Done

- [ ] 8+ shadcn-Primitives (Button, Card, Input, Dialog, Dropdown, Toast, Avatar, Badge)
- [ ] **Material Symbols Rounded** als Icon-System (font-variation-settings, gefüllte Variante)
- [ ] **Lucide-React komplett entfernt** (Suche `lucide-react` ergibt 0 Hits)
- [ ] Design-Tokens: light + dark, Tailwind-Integration
- [ ] **BEIDE Primary-Colors als Token:** `primary` (#347356) + `primary-alt` (#059669)
- [ ] i18n: de + en, alle häufigen Keys
- [ ] PWA: Install-Prompt + Offline-Indicator
- [ ] Tests: ≥ 80% Coverage für Primitives + i18n + Icon
- [ ] All Quality-Gates PASSED

## Migration-Checkliste (Lucide → Material Symbols)

- [ ] `lucide-react` aus `package.json` entfernt (Dependency + Lockfile)
- [ ] Alle Lucide-Imports identifiziert via `rg "from 'lucide-react'"` (sollte 0 sein)
- [ ] Icon-Mapping-Tabelle erstellt (Lucide-Name → Material-Symbol-Name) — z.B.:
  - `ShoppingCart` → `shopping_cart`
  - `User` → `person`
  - `Search` → `search`
  - `Home` → `home`
  - `Menu` → `menu`
  - `X` → `close`
  - `Check` → `check`
  - `ChevronRight` → `chevron_right`
  - `Plus` → `add`
  - `Trash2` → `delete`
  - `Edit` → `edit`
  - `LogOut` → `logout`
  - `Eye` / `EyeOff` → `visibility` / `visibility_off`
  - `Wifi` / `WifiOff` → `wifi` / `wifi_off`
  - `MapPin` → `location_on`
  - `Calendar` → `schedule`
- [ ] Font-Preload in `index.html` ergänzt
- [ ] `material-symbols-rounded` CSS-Klasse in `globals.css` definiert
