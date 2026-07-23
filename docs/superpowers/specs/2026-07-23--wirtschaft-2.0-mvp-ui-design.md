# WIRtschaft 2.0 — MVP UI/UX Design Specification

> **Created:** 2026-07-23
> **Status:** Approved (pending user review)
> **Scope:** Komplettes Design-System + alle MVP-Webapp-Pages (Landing, Auth, Onboarding, Discover-Map)
> **Author:** Mavis (brainstorming-session mit Sebi)

## Executive Summary

WIRtschaft 2.0 bekommt ein modernes, minimalistisches, animiertes UI basierend auf **shadcn/ui + Material Symbols + Framer Motion** mit **Light/Dark-Theme** und **beiden Brand-Primaries** (Forest Green #347356 + Emerald #059669) als A/B-Test-Ready-Tokens. Die Webapp unterstützt **Deutsch** (Hauptsprache) und ist **i18n-ready** für Englisch.

Ziel: Solo-Entwickler kann in 3-4 Tagen eine kohärente, professionelle UI ausliefern, die B2C (Consumer), B2B (Business) und B2G (Municipal) gleichermaßen anspricht, mit Premium-Developer-Tool-Feel durch Spring-Physics-Animationen.

## Goals

- **Konsistentes Design-System** über alle MVP-Pages (keine Insel-Designs)
- **Modern + Minimalistisch** durch shadcn-Defaults, System-Fonts, M3-Token-System
- **Animiert** durch Framer Motion (Spring-Physics, Stagger, Layout-Transitions)
- **B2G-tauglich** durch Light+Dark-Theme + System-Preference-Default
- **A/B-Test-Ready** durch Brand-Color-Tokens (Forest + Emerald, umschaltbar zur Laufzeit)
- **Mobile-First** durch Split-View (Desktop) + Bottom-Sheet (Mobile)
- **Performant** durch Code-Splitting (MapLibre lazy-loaded) + Tree-Shaking
- **Accessible** durch WCAG-AA, axe-core-Tests, semantisches HTML

## Non-Goals

- ❌ Multi-Brand-Theme-System (mehr als 2 Brands) — später
- ❌ Eigene Komponenten-Library (z.B. Storybook-Publishing) — später
- ❌ Custom-Icon-Set (eigene SVGs) — Material Symbols reicht
- ❌ Custom-Font-Loading (z.B. Inter, Geist) — System-Font spart Bundle
- ❌ RTL-Sprachen — MVP nur LTR
- ❌ High-Contrast-Mode (extra a11y) — Phase nach MVP
- ❌ Offline-First / PWA — Phase nach MVP (Welle 4)
- ❌ E2E-Tests in diesem Design-Spec (kommen in eigenem Plan, Phase 6)

## Background

WIRtschaft 1.0 hatte kein konsistentes Design-System, jede Page war anders. Für 2.0 brauchen wir eine klare Foundation, die:
- Mit Solo-Entwickler-Pace umsetzbar ist (copy-paste-Komponenten, keine Custom-Builds)
- Sich "lebendig" anfühlt (Animationen) ohne "verspielt" zu wirken
- B2G-tauglich ist (Landkreise, Verwaltungen erwarten professionelles Auftreten)
- B2C/B2B nicht abschreckt (Producer sind keine Designer, Consumer wollen Klarheit)
- Multi-Rolle-User (User kann Consumer + Business gleichzeitig sein) im UI abbildet

shadcn/ui löst das: copy-paste in eigenes Repo, kein Vendor-Lock, alles customizeable. Plus M3-Token-Generierung aus einem Primary-Token ergibt ~30 konsistente Farb-Tokens.

## Detailed Design

### 1. Architecture & Tech-Stack

**Stack-Erweiterungen** zu `apps/webapp/package.json`:

| Layer | Wahl | Version | Warum |
|-------|------|---------|-------|
| CSS | Tailwind CSS | v3.4+ | shadcn-Standard, JIT, tree-shakeable |
| CSS-Animation | tailwindcss-animate | v1.0+ | shadcn-Default für Page-Transitions, Modal, Toast |
| Components | shadcn/ui | latest | manuell kopiert nach `components/ui/` |
| Icons | Material Symbols Outlined | variable font | 2500+ Icons, 1 HTTP-Request, im MVP-Plan (Welle 4 Plan 04) |
| Animation | `motion` (vormals Framer Motion) | v11+ | Spring-Physics, Layout-Animation, ~50KB |
| Routing | React Router | v7 | bereits im Plan |
| i18n | i18next + react-i18next | v23+ / v15+ | Standard-Setup |
| Forms | react-hook-form + zod | v7+ / v3+ | bereits im Plan |
| Maps | maplibre-gl + react-map-gl/maplibre | v5+ / v7+ | bereits im Plan, MIT |
| Theme | next-themes | v0.4+ | `prefers-color-scheme` + localStorage-Persistenz |
| State-Server | @tanstack/react-query | v5+ | bereits im Plan |
| Test | Vitest + Testing-Library + MSW | latest | bereits im Plan |

**Verzeichnisstruktur**:

```
apps/webapp/src/
├── components/
│   ├── ui/                  # shadcn-Komponenten (button, card, input, dialog, sheet, ...)
│   ├── theme/               # ThemeProvider, ThemeToggle
│   └── map/                 # MapView, PinLayer, DetailDrawer
├── pages/
│   ├── Landing.tsx          # Public Landing-Page
│   ├── auth/
│   │   ├── SignIn.tsx
│   │   └── SignUp.tsx
│   ├── onboarding/
│   │   ├── OnboardingWizard.tsx
│   │   ├── RoleStep.tsx
│   │   ├── ProfileStep.tsx
│   │   └── LocationStep.tsx
│   ├── discover/
│   │   ├── DiscoverPage.tsx
│   │   ├── DiscoverSidebar.tsx
│   │   └── ResultCard.tsx
│   ├── groups/
│   │   └── GroupDetail.tsx
│   ├── products/
│   │   └── ProductDetail.tsx
│   └── me/
│       └── ProfilePage.tsx
├── lib/
│   ├── api.ts               # fetch-Wrapper mit Bearer + 401-Refresh
│   ├── cn.ts                # className-Merger (shadcn-Helper)
│   ├── auth-context.tsx     # AuthContext (user + accessToken)
│   └── query-client.ts
├── i18n/
│   ├── config.ts            # i18next init
│   └── locales/
│       ├── de/common.json
│       └── en/common.json  # leer/placeholder, später gefüllt
├── theme/
│   ├── tokens.css           # CSS-Vars (Light/Dark + Brand)
│   ├── forest.css           # Brand-Theme Forest Green
│   ├── emerald.css          # Brand-Theme Emerald
│   └── fonts.css            # Material Symbols Import
├── router.tsx
└── main.tsx
```

### 2. Design-Token-System

#### Farbsystem (M3-Generierung)

**Brand-Theme-Wechsel** via CSS-Variable-Override zur Laufzeit (kein Reload):

```css
/* themes/forest.css (default) */
:root[data-brand="forest"] {
  --primary: #347356;
  --primary-foreground: #ffffff;
  --primary-container: #b6f5d0;
  --on-primary-container: #002111;
  /* M3 generiert ~20 weitere Tokens via Algorithmen */
}

/* themes/emerald.css */
:root[data-brand="emerald"] {
  --primary: #059669;
  --primary-foreground: #ffffff;
  --primary-container: #a7f3d0;
  --on-primary-container: #022c1d;
  /* ... */
}
```

**Theme-Switch**: `<html data-brand="emerald">` setzen, CSS-Vars überschreiben sich automatisch.

**Dark-Mode**: separat über `<html class="dark">` (next-themes managed), ~20 Surface-Tokens flippen automatisch (z.B. `--surface: #fefcf7` → `#14110f`).

**M3-Token-Kategorien**:

| Kategorie | Tokens | Generiert aus |
|-----------|--------|---------------|
| **Primary** | `primary`, `primary-foreground`, `primary-container`, `on-primary-container` | `--primary` |
| **Secondary** | `secondary`, `secondary-foreground`, `secondary-container`, ... | Neutral-Akzent |
| **Surface** | `background`, `foreground`, `card`, `popover`, `muted`, `accent` | Light: warm-white, Dark: deep-near-black |
| **State** | `success`, `warning`, `destructive`, `info` | M3-Ableitungen |
| **Border/Ring** | `border`, `input`, `ring` | Konsistente Focus-Rings |
| **Radius** | `radius-sm` (0.375rem), `radius-md` (0.5rem), `radius-lg` (0.75rem) | shadcn-Default |
| **Spacing** | M3-Grid 4dp | `p-2` = 8px, `p-4` = 16px |
| **Elevation** | shadcn-Default | `shadow-sm/md/lg` |

#### Typography (System-Font, kein Custom-Load)

```css
--font-sans: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif;
--font-mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
```

**Skala**: `text-xs (12px) → text-9xl (128px)`, M3-Type-Scale orientiert (`text-base` = 16px, `text-lg` = 18px).

#### Icon-System (Material Symbols)

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined" rel="stylesheet" />
```

```tsx
<span className="material-symbols-outlined">add_location</span>
```

**Subcategory-Icons** (für Map-Pins):
- `agriculture` → LANDWIRTSCHAFT
- `carpenter` → HANDWERK
- `apartment` → HAUSVERWALTUNG
- `medical_services` → GESUNDHEIT
- `restaurant` → GASTRO
- `school` → BILDUNG
- `handyman` → DIENSTLEISTUNG
- `more_horiz` → SONSTIGE

**Variable-Font-Achsen**: `fill` (0/1), `wght` (100-700), `grad` (-50/200), `opsz` (20-48).

### 3. Komponenten-Bibliothek

**shadcn/ui Komponenten** (kopiert nach `apps/webapp/src/components/ui/`):

| Komponente | Verwendung |
|------------|------------|
| `Button` | Primary-Actions, Sekundär-Actions, Icon-Buttons, Ghost-Variants |
| `Card` | Group-Cards, Product-Cards, Onboarding-Step-Cards |
| `Input` / `Textarea` | Form-Inputs (Login, Onboarding) |
| `Label` | Form-Labels (mit a11y) |
| `Dialog` | Bestätigungen, kleine Forms |
| `Sheet` | Detail-Drawer (rechts-slide, mobile bottom-sheet) |
| `Toast` (via Sonner) | Action-Confirmations, Errors |
| `Skeleton` | Loading-States (Cards, Map-Region) |
| `Avatar` | User-Profile-Pics, Group-Logos |
| `Badge` | Group-Subcategory, Verification-Status, Stock-Status |
| `Separator` | Visuelle Trennung |
| `Tabs` | Onboarding-Step-Indicator, Filter-Tabs |
| `Progress` | Onboarding-Wizard-Progress |
| `Tooltip` | Pin-Hover, Icon-Buttons |
| `Select` | Subcategory-Dropdown, Filter-Sortierung |
| `Checkbox` / `RadioGroup` | Onboarding-Step-Auswahl, Filter |
| `Switch` | Theme-Toggle (alternativ zu Button) |
| `DropdownMenu` | User-Menu im Header |

**Custom-Komponenten** (in `apps/webapp/src/components/`):

| Komponente | Zweck |
|------------|-------|
| `theme/ThemeProvider` | Wrappt `<html>` mit `next-themes`, persistiert in localStorage |
| `theme/ThemeToggle` | 3-State-Toggle (Light / Dark / System) |
| `theme/BrandThemeToggle` | 2-State-Toggle (Forest / Emerald) |
| `map/MapView` | MapLibre-Wrapper, akzeptiert `pins`, `center`, `zoom` |
| `map/PinLayer` | rendert Pins als HTML-Markers mit `motion.div` Spring-In |
| `map/DetailDrawer` | Sheet/Dialog-Hybrid, slide-from-right (desktop) / bottom-sheet (mobile) |
| `layout/AppShell` | Sticky-Header + Container, default-Layout für alle auth-required-Pages |
| `layout/AuthShell` | Centered-Card-Layout für /signin, /signup |

### 4. Page-Layouts

#### 4.1 Landing-Page (`/`)

```
┌─────────────────────────────────────────────────┐
│ [Logo WIRtschaft]              [Theme] [Sign in]│  ← sticky header, blur on scroll
├─────────────────────────────────────────────────┤
│                                                 │
│   Regional. Direkt. Lebendig.                   │  ← h1, fade-in (motion: 0.5s)
│   WIRtschaft verbindet Erzeuger,                │
│   Handwerk und Nachfragen in deiner Region.     │
│                                                 │
│   [Jetzt registrieren]  [Karte ansehen]         │  ← CTAs, hover scale 1.03
│                                                 │
├─────────────────────────────────────────────────┤
│   ┌──────┐  ┌──────┐  ┌──────┐                  │  ← 3 feature-cards
│   │ 🌾   │  │ 🪚   │  │ 🏛️   │                     │   stagger-in (0.1s delay each)
│   │Bauer │  │Tischl│  │Gemein│
│   └──────┘  └──────┘  └──────┘                  │
└─────────────────────────────────────────────────┘
```

**Features**: IntersectionObserver triggert Feature-Card-Animation beim Scrollen.

#### 4.2 Auth-Pages (`/signin`, `/signup`)

- Centered-Card, max-width 400px, viel Whitespace
- Logo oben, Headline, Form, CTA, Alternativ-Link
- Inline-Validation (zod) mit rot-animierten Errors
- `<AuthGuard>` redirectet eingeloggte User nach `/discover`

#### 4.3 Onboarding-Wizard (`/onboarding`)

- 3 Steps: Rolle → Profil → Standort
- Progress-Bar mit `motion.div` width-animation
- Step-Transition via `AnimatePresence` (slide-left/right je nach direction)
- Form-Data in URL-SearchParams (Reload-safe, Back-Button funktioniert)
- Skip-Option für Demo-Daten (für schnelles Testen)

**Step 1 (Rolle)**: 3 Karten (Consumer / Municipal / Business), Click-Scale-Animation 0.97, dann slide-out. BUSINESS reveals Subcategory-Dropdown.

**Step 2 (Profil)**: Group-Name, Beschreibung, Cover-Image-URL, Save-Button.

**Step 3 (Standort)**: PLZ-Input (autocomplete via Nominatim via `lib/api.ts` → `/geocode?q=PLZ`), Anzeige "Mein Standort: Demmin, MV" mit Map-Pin-Icon, Radius-Slider (10-100km).

#### 4.4 Discover-Map (`/discover`) — visuell komplexeste Page

**Desktop (≥1024px)**:

```
┌──────────────────────────────┬──────────────────┐
│                              │  [Filter] [⚙]    │
│                              │                  │
│         MAP (60%)            │  📍 Hof Sonnen.. │
│       (MapLibre)             │  LANDWIRTSCHAFT  │
│                              │  2.8 km · ✓      │  ← ResultCard, hover lift
│   • pin (Hof)                │                  │
│       • pin (Tisch)          │  📍 Tischlerei.. │
│   •                          │  HANDWERK        │
│       • pin (Bauer)          │  5.1 km          │
│                              │                  │
│   User-Location-Indicator    │  📍 Bäckerei     │
│   (blauer Punkt, animated)   │  GASTRO          │
│                              │  12 km           │
│                              │                  │
└──────────────────────────────┴──────────────────┘
```

**Mobile (<1024px)**: Map fullscreen, Bottom-Sheet mit Liste (drag-to-expand).

**Map-spezifische Animationen**:
- **Pin-Pop-In**: `motion.div` spring-in, delay stagger 50ms
- **Pin-Hover**: Scale 1.15, Tooltip mit Name + Distanz
- **User-Location-Indicator**: Sanftes Pulsieren (CSS-Animation, 2s loop)
- **Detail-Drawer**: Slide-from-right (mobile: bottom-sheet mit drag)
- **Filter-Change**: Sidebar-Cards reorder via `layout`-Prop (FLIP-Animation)

#### 4.5 Group-Detail (`/groups/:id`)

- Hero-Image (Cover), Logo, Name, Subcategory-Badge, Verification-Badge
- Tabs: "Info" / "Produkte" / "Team"
- "Kontakt aufnehmen"-Button (Phase 5+: Direct-Messaging, MVP: E-Mail-Link)
- Group-Member-Liste (nur für Member sichtbar, IDOR-Safe)

#### 4.6 Product-Detail (`/products/:id`)

- Image-Gallery, Preis, Einheit, Stock-Status-Badge
- Group-Card-Verlinkung
- "In den Warenkorb"-Button (disabled in MVP, Phase 5+)
- Ähnliche Produkte in der Nähe (Map-Discovery nutzen)

#### 4.7 Profile-Page (`/me`)

- Avatar, Name, Primary-Group-Switcher (Multi-Rolle)
- Notification-Settings
- Sprache, Theme-Preferences
- Logout-Button

### 5. Animation-Patterns (Framer Motion)

| Pattern | Library | Beispiel | Duration |
|---------|---------|----------|----------|
| Page-Transition | `AnimatePresence` | Route-Wechsel: fade+slide | 300ms |
| Stagger-List | `motion.div` mit `staggerChildren` | Discover-Sidebar, Feature-Cards | 100ms zwischen items |
| Layout-Reorder | `motion.div layout` | Filter-Ergebnisse sortieren | 250ms spring |
| Spring-Hover | `whileHover={{ scale: 1.03 }}` | Buttons, Cards | spring-stiffness 300 |
| Modal/Drawer | `AnimatePresence` + `motion.aside` | Detail-Drawer | spring-stiffness 250, damping 30 |
| Skeleton-Loader | shadcn `Skeleton` + pulse | API-Loading-States | 1.5s pulse |
| Toast | shadcn `Sonner` | Action-Confirmations | 200ms slide-in |
| Theme-Switch | CSS-Transition `color/background` | Global | 200ms ease |
| User-Pulse | CSS-Animation `pulse` | User-Location-Indicator | 2s infinite |
| Pin-Pop | `motion.div` spring | Map-Discovery | spring-stiffness 200, damping 15 |

**Default spring config**: `{ stiffness: 300, damping: 30 }` (snappy, nicht zu weich).

### 6. Datenfluss, Auth, Error-Handling

#### 6.1 Auth-Flow (Client-Side)

```
1. User → /signup
2. POST /auth/register → Backend setzt refresh-token-Cookie + returns accessToken
3. lib/api.ts speichert accessToken in Memory (NICHT localStorage, sicherer)
4. Navigate to /onboarding
5. Bei 401: api.ts ruft /auth/refresh (Cookie-basiert), refreshed accessToken, retry original request
6. Bei 401+refresh-fail: navigate /signin
```

**Auth-Context** (`lib/auth-context.tsx`):

```tsx
interface AuthContext {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  login(email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  refreshUser(): Promise<void>;
}
```

#### 6.2 API-Layer (`lib/api.ts`)

```ts
class ApiClient {
  private accessToken: string | null = null;
  
  async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: 'include', // Cookie-Refresh
      headers: {
        'Content-Type': 'application/json',
        ...(this.accessToken && { Authorization: `Bearer ${this.accessToken}` }),
        ...init.headers,
      },
    });
    
    if (response.status === 401 && !path.includes('/auth/')) {
      await this.refreshToken();
      return this.request(path, init); // retry
    }
    
    if (!response.ok) {
      const error = await response.json();
      throw new ApiError(error.message, response.status, error.code);
    }
    
    return response.json();
  }
}
```

#### 6.3 Data-Fetching Pattern (TanStack-Query)

```tsx
// pages/discover/DiscoverPage.tsx
const { data, isLoading, error } = useQuery({
  queryKey: ['discover', { lat, lng, radiusKm, types }],
  queryFn: () => apiClient.request<DiscoverResult>(`/discover?...`),
  staleTime: 1000 * 30, // 30s
});
```

**Loading**: `Skeleton`-Komponenten
**Error**: Toast (Sonner) + Error-Boundary als Fallback
**Success**: Stagger-Animation für Result-Cards

#### 6.4 Error-Handling (3-Schichten)

| Schicht | Tool | Wann |
|---------|------|------|
| **Network/API** | `ApiError`-Klasse + Toast (Sonner) | User-facing, klar verständlich |
| **Component-Tree** | React Error-Boundary | Unerwartete Crashes, "Etwas ist schiefgelaufen"-Page mit Reset-Button |
| **Form-Validation** | react-hook-form + zod | Inline-Fehler unter Inputs, rot animiert |

#### 6.5 State-Management

| State | Library | Wo |
|-------|---------|-----|
| Server-State (API-Cache) | TanStack Query | Global via `QueryClientProvider` |
| Auth-State (user + token) | React Context | `AuthContext` in `main.tsx` |
| UI-State (Theme, Onboarding-Step) | React State + localStorage | `next-themes` + `useState` |
| Form-State | react-hook-form | Pro Form-Komponente |
| Map-State (Lat/Lng, Zoom) | URL-SearchParams + MapLibre-State | Discover-Page |

### 7. Testing-Strategie

| Layer | Tool | Was | Coverage-Ziel |
|-------|------|-----|---------------|
| **Unit** | Vitest + Testing-Library | shadcn-Komponenten (Button, Card, ThemeToggle) | 80%+ |
| **Hook** | Vitest + `@testing-library/react` | `useAuth`, `useDiscover` | 80%+ |
| **Integration** | Vitest + MSW (Mock Service Worker) | API-Endpoints gemockt, Page-Tests | Critical paths |
| **E2E** | Playwright | Signup-Flow, Onboarding, Discover-Map | Happy-Paths |
| **A11y** | `axe-core` + `@testing-library/jest-dom` | WCAG AA-Compliance | automatisch in Tests |

**Test-Setup**: Vitest jsdom (bereits in `apps/webapp`), `MSW` für API-Mocking.

### 8. Build-Optimierungen (Production)

| Optimization | Tool | Impact |
|--------------|------|--------|
| Code-Splitting | `lazy()` + `<Suspense>` | MapLibre nur auf /discover laden |
| Bundle-Analyse | `rollup-plugin-visualizer` | Periodic check für Bundle-Bloat |
| Tree-Shaking | Tailwind v3 JIT + shadcn | nur genutzte Klassen im Bundle |
| Font-Loading | `<link rel="preconnect">` + `display=swap` | Google-Fonts nicht-blockierend |
| Image-Optimization | `vite-imagetools` (Welle 4 Plan 01) | AVIF/WebP, responsive sizes |

### 9. Lighthouse-Targets (Phase 6)

| Metric | Target |
|--------|--------|
| Performance | ≥ 80 |
| Accessibility | ≥ 90 |
| Best Practices | ≥ 90 |
| SEO | ≥ 80 |

**Bundle-Size-Targets**:
- Initial JS (Landing): < 100KB gzipped
- /discover JS (mit MapLibre): < 400KB gzipped
- CSS: < 30KB gzipped (Tailwind purges unused)

### 10. i18n-Setup

**`apps/webapp/src/i18n/config.ts`**:

```ts
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import deCommon from './locales/de/common.json';
import enCommon from './locales/en/common.json';

i18n.use(initReactI18next).init({
  resources: {
    de: { common: deCommon },
    en: { common: enCommon }, // placeholder, später gefüllt
  },
  lng: 'de', // default
  fallbackLng: 'de',
  defaultNS: 'common',
  interpolation: { escapeValue: false },
});
```

**Verwendung in Komponenten**:

```tsx
import { useTranslation } from 'react-i18next';

function MyComponent() {
  const { t } = useTranslation();
  return <h1>{t('hero.title')}</h1>;
}
```

**TFunction-Pattern** (siehe Memory): `import type { TFunction } from "i18next"` für Child-Component-Props, nicht `(key: string) => string`.

## Implementation Approach

### Phasen (3-4 Tage Solo)

1. **Foundation** (~1 Tag):
   - Tailwind + tailwindcss-animate installieren
   - Theme-Tokens (Light/Dark + Forest/Emerald)
   - shadcn-Komponenten koppieren (Button, Card, Input, Label, Skeleton, Toast/Sonner)
   - Material Symbols Font einbinden
   - `lib/cn.ts` + `lib/query-client.ts`
   - Theme-Provider + Theme-Toggle + Brand-Toggle

2. **Routing + Auth** (~0.5 Tag):
   - React Router v7 Setup
   - `lib/api.ts` + `lib/auth-context.tsx`
   - `AuthGuard` (redirect to /signin if not authed)
   - SignIn/SignUp-Pages

3. **Onboarding-Wizard** (~0.5 Tag):
   - 3 Steps mit Step-Transition
   - react-hook-form + zod
   - URL-SearchParams für Reload-Safety

4. **Discover-Map** (~1-1.5 Tage):
   - MapView mit MapLibre
   - Pin-Layer mit Spring-Animation
   - Sidebar mit stagger-Cards
   - Filter (Type, Subcategory, Radius)
   - Detail-Drawer
   - User-Location-Indicator
   - Bottom-Sheet für Mobile

5. **Detail-Pages + Profile** (~0.5 Tag):
   - Group-Detail
   - Product-Detail
   - Profile-Page mit Primary-Group-Switcher

6. **Lighthouse + Polish** (~0.5 Tag):
   - Performance-Pass (Code-Splitting, Font-Loading)
   - A11y-Pass (Keyboard-Nav, Screen-Reader, Focus-States)
   - Cross-Browser-Test (Safari, Firefox, Chrome)

### Tech-Entscheidungen (rationale)

- **shadcn/ui statt MUI/Chakra**: Copy-Paste, kein Bundle-Bloat, customizeable, M3-Token-kompatibel
- **Framer Motion statt CSS-only**: Spring-Physics + Layout-Animation + AnimatePresence sind CSS nicht möglich, der "lebendige"-Faktor kommt davon
- **System-Font statt Inter**: 0KB Download, passt zu OS, "modern by default" 2026
- **Material Symbols statt Lucide/Heroicons**: Variable-Font (1 Request für 2500+ Icons), im MVP-Plan schon vorgesehen
- **TanStack-Query statt SWR**: bereits im Stack, etabliert, devtools
- **next-themes statt Custom**: `prefers-color-scheme` out-of-the-box, localStorage-Persistenz, FOUC-Prevention
- **MSW statt Mirage**: Standard für Vitest-Tests, etabliert
- **Forest + Emerald als Tokens**: 1° of color, A/B-Test-Ready, M3-Generierung ergibt konsistente Ableitungen

## Success Criteria

- [ ] Webapp zeigt Landing-Page mit Hero, Feature-Cards, Theme-Toggle
- [ ] Light/Dark/System-Theme-Switch funktioniert mit smooth color-transition
- [ ] Brand-Toggle (Forest ↔ Emerald) wechselt Primary-Color zur Laufzeit ohne Reload
- [ ] User kann sich registrieren, Onboarding-Wizard durchlaufen, kommt auf Discover
- [ ] Discover-Map zeigt MapLibre-Karte mit Pins, User-Location-Indicator, Sidebar
- [ ] Filter (Type, Subcategory, Radius) re-fetched + animiert Result-Cards
- [ ] Click auf Pin öffnet Detail-Drawer mit Group/Product-Info
- [ ] Mobile: Bottom-Sheet mit Liste, Map im Hintergrund sichtbar
- [ ] Lighthouse-Score: Performance ≥ 80, Accessibility ≥ 90
- [ ] Bundle-Size: Landing < 100KB, Discover < 400KB gzipped
- [ ] 80%+ Test-Coverage für UI-Komponenten + Hooks
- [ ] 90+ E2E-Tests (Phase 6) für Signup/Onboarding/Discover
- [ ] WCAG AA: Keyboard-Nav funktioniert, Screen-Reader-freundlich, Focus-States sichtbar

## Out-of-Scope (für spätere Wellen)

- Multi-Brand-Theme-System (mehr als 2 Brands)
- Eigene Komponenten-Library (z.B. Storybook-Publishing)
- Custom-Icon-Set (eigene SVGs)
- High-Contrast-Mode (extra a11y)
- Offline-First / PWA
- Direct-Messaging (kommt in Welle 4)
- Cart + Checkout + Stripe (Welle 5)
- Push-Notifications (Welle 4)
- Marketing-Landing-Page mit Video (Welle 6)
- Admin-Dashboard (Welle 6)

## Open Questions

- (none — alle Antworten im Brainstorming geklärt)

## Approval

- [x] Section 1 (Architecture & Stack) — approved
- [x] Section 2 (Design-Token-System) — approved
- [x] Section 3 (Page-Layouts + Animations) — approved
- [x] Section 4 (Datenfluss + Auth + Testing) — approved
- [ ] User final review (pending)
