# Welle 4 Plan 03: Routing + AuthGuard + AppShell

> **Status:** ✅ DONE (MVP Phase 1-5, Commits `75b5166d`, `3a213a76`, `f1fa8e05`) | **Repo:** wirtschaft-2.0/apps/webapp | **Aufwand:** 1.5 Tage
> **Spec:** `docs/superpowers/specs/2026-07-23--wirtschaft-2.0-mvp-ui-design.md` (Page-Layouts-Section)
> **Plan-Refresh:** 2026-07-24 — alte Multi-Repo-Version (`*.old.md`) archiviert. Jetzt React Router v7 + group-basierte Routing-Logik.

## Goal

React Router v7 mit verschachteltem Routing, AuthGuard-basiertem Onboarding-Gate, AppShell als globaler Layout-Wrapper mit Header, Bottom-Sheet-Pattern, Map-Integration, A11y (SkipToContent, ARIA, focus-visible).

## Architektur (Ist-Stand)

```
apps/webapp/src/
├── router.tsx                          # createBrowserRouter mit geschachtelten Routes
├── components/
│   ├── layout/
│   │   ├── AppShell.tsx                # Header + main + Footer + SkipToContent
│   │   └── __tests__/AppShell.test.tsx
│   ├── SkipToContent.tsx               # WCAG 2.4.1 Bypass-Block
│   ├── PageTransition.tsx              # AnimatePresence + Fade-Slide
│   ├── ErrorBoundary.tsx               # class-component, Reset-Button
│   ├── BetaBanner.tsx                  # env-toggleable
│   ├── CookieConsent.tsx               # DSGVO
│   └── icons.tsx                       # Material-Symbols-Wrapper
├── components/theme/                   # ThemeProvider + ThemeToggle + BrandToggle
├── components/map/                     # MapView + MapViewWithControls + PinLayer + UserLocationMarker
└── pages/
    ├── LandingPage.tsx
    ├── auth/ (SignIn, SignUp)
    ├── onboarding/OnboardingWizard.tsx
    ├── discover/DiscoverPage.tsx
    ├── groups/GroupDetail.tsx
    ├── products/ProductDetail.tsx
    └── me/ProfilePage.tsx
```

## Task 1: React Router v7 Setup ✅ DONE (Commit `75b5166d`)

**Files:**
- `apps/webapp/src/router.tsx`
- `apps/webapp/src/main.tsx` (mount mit `<RouterProvider>`)

**router.tsx (Ist-Stand, gekürzt):**
```typescript
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { AuthGuard } from './lib/AuthGuard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PageTransition } from './components/PageTransition';

import { LandingPage } from './pages/LandingPage';
import { SignIn } from './pages/auth/SignIn';
import { SignUp } from './pages/auth/SignUp';
import { OnboardingWizard } from './pages/onboarding/OnboardingWizard';
import { DiscoverPage } from './pages/discover/DiscoverPage';
import { GroupDetail } from './pages/groups/GroupDetail';
import { ProductDetail } from './pages/products/ProductDetail';
import { ProfilePage } from './pages/me/ProfilePage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    errorElement: <ErrorBoundary />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'signin', element: <SignIn /> },
      { path: 'signup', element: <SignUp /> },
      {
        path: 'onboarding',
        element: (
          <AuthGuard requireOnboarded={false}>
            <OnboardingWizard />
          </AuthGuard>
        ),
      },
      {
        path: 'discover',
        element: (
          <AuthGuard>
            <PageTransition>
              <DiscoverPage />
            </PageTransition>
          </AuthGuard>
        ),
      },
      {
        path: 'groups/:id',
        element: (
          <AuthGuard>
            <PageTransition>
              <GroupDetail />
            </PageTransition>
          </AuthGuard>
        ),
      },
      {
        path: 'products/:id',
        element: (
          <AuthGuard>
            <PageTransition>
              <ProductDetail />
            </PageTransition>
          </AuthGuard>
        ),
      },
      {
        path: 'profile',
        element: (
          <AuthGuard>
            <PageTransition>
              <ProfilePage />
            </PageTransition>
          </AuthGuard>
        ),
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
```

**Wichtige Änderungen ggü. altem Plan:**
- **React Router v7** (nicht v6) — neue `createBrowserRouter`-API ist Standard
- **Group-basiert** statt Role-basiert: `GroupDetail` und `ProductDetail` als generische Routes
- **PageTransition** wrappt alle authenticated pages für AnimatePresence
- **ErrorBoundary** als `errorElement` für Route-Errors
- **Catch-all `*` → `/`** statt 404-Page (MVP-Vereinfachung)

## Task 2: AppShell ✅ DONE (Commit `f1fa8e05`)

**Files:**
- `apps/webapp/src/components/layout/AppShell.tsx`
- `apps/webapp/src/components/layout/__tests__/AppShell.test.tsx`

**AppShell.tsx (Ist-Stand):**
```typescript
import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { SkipToContent } from '@/components/SkipToContent';
import { Header } from './Header';
import { Footer } from './Footer';
import { CookieConsent } from '@/components/CookieConsent';
import { BetaBanner } from '@/components/BetaBanner';
import { PlausiblePageview } from '@/lib/plausible';

export function AppShell() {
  const location = useLocation();

  // Plausible-Pageview-Track
  useEffect(() => {
    PlausiblePageview();
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col">
      <SkipToContent />
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>
      <Footer />
      <CookieConsent />
      {import.meta.env.VITE_SHOW_BETA_BANNER === 'true' && <BetaBanner />}
    </div>
  );
}
```

**A11y-Features (alle WCAG-AA):**
- `SkipToContent` als erstes fokussierbares Element (WCAG 2.4.1 Bypass Blocks)
- `main` mit `id="main-content" tabIndex={-1}` für Skip-Target
- `Header` mit `role="banner"` und `aria-label="Hauptnavigation"`
- `Footer` mit `role="contentinfo"`
- `focus-visible:ring-2` global via Tailwind

**Per-Page-Komponenten:**
- `Header` (Logo + User-Menu + Theme-Toggle + Brand-Toggle, role="banner")
- `Footer` (Impressum-Link + DSGVO-Link, role="contentinfo")
- `CookieConsent` (DSGVO, 3-Button-Option, 800ms-Delay)
- `BetaBanner` (env-toggleable via `VITE_SHOW_BETA_BANNER`)

## Task 3: DiscoverPage-Layout ✅ DONE (Commit `3a213a76`)

**Files:**
- `apps/webapp/src/pages/discover/DiscoverPage.tsx`
- `apps/webapp/src/components/map/MapView.tsx` (lazy-loaded via `React.lazy`)
- `apps/webapp/src/components/map/MapViewWithControls.tsx` (Sidebar + Map + Bottom-Sheet)

**Layout-Pattern (Mobile-First):**
- **Mobile:** Vollbild-Map (oben) + Bottom-Sheet mit Result-List (drag-to-expand)
- **Desktop (md+):** Split-View — Sidebar (40%) mit Filter+Results | Map (60%)

**Filter-Toolbar:**
- Search-Input (Volltext)
- Category-Filter (Chips mit Group-Subcategory)
- Sort-Dropdown (distance / name / newest)
- Radius-Slider (5-100km)

**Detail-Drawer:**
- Click auf Pin in Map oder Item in Sidebar → springt zu `/groups/:id` oder `/products/:id`
- Auf Mobile: Bottom-Sheet expanded
- Auf Desktop: Sidebar-Pane rechts (oder Navigation)

**Map-Stack:**
- MapLibre GL JS v6 (MIT)
- OpenFreeMap (Liberty Style, kostenlos, Open-Source)
- PinLayer: HTML-Marker (Material-Symbol-Icon)
- UserLocationMarker: CSS-Pulse-Animation

## Task 4: LandingPage ✅ DONE (Commit `75b5166d`)

**Files:**
- `apps/webapp/src/pages/LandingPage.tsx`

**Layout:**
- Hero (Headline + Subline + 2 CTAs: "Jetzt entdecken" + "Mehr erfahren")
- 3 Feature-Cards (Lokale Produkte / Direkt vom Erzeuger / Nachhaltige Wirtschaft)
- Trust-Section (Beta-Hinweis mit BetaBanner-Verweis)
- Footer (Impressum + DSGVO)

**A11y:** axe-core grün, korrekte Heading-Hierarchie (h1 → h2 → h3)

## Task 5: ProfilePage ✅ DONE (Commit `75b5166d`)

**Files:**
- `apps/webapp/src/pages/me/ProfilePage.tsx`

**Sections:**
- User-Info (Display-Name, Email, Role-Badge)
- Primary-Group-Card (Name, Subcategory, Region)
- Group-Membership-Liste (andere Groups)
- Logout-Button (mit Confirm-Dialog)
- Account-Delete-Button (für DSGVO Art. 17 — noch nicht implementiert, in Welle 7)

## Task 6: A11y + ErrorBoundary ✅ DONE (Commit `f1fa8e05`)

**Files:**
- `apps/webapp/src/components/SkipToContent.tsx`
- `apps/webapp/src/components/ErrorBoundary.tsx`
- `apps/webapp/src/__tests__/setup-axe.ts` (vitest-axe-Setup)
- `apps/webapp/src/__tests__/App.test.tsx` (mit `axe()`-Check)

**SkipToContent.tsx (Ist-Stand):**
```typescript
export function SkipToContent() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md"
    >
      Zum Hauptinhalt springen
    </a>
  );
}
```

**ErrorBoundary.tsx (Ist-Stand):**
```typescript
import { Component, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) { return { error }; }

  componentDidCatch(error: Error, info: any) {
    // Sentry-capture in Production
    if (import.meta.env.PROD) {
      import('@/lib/sentry').then(({ captureException }) => captureException(error));
    }
    console.error('[ErrorBoundary]', error, info);
  }

  reset = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center p-8">
          <h1 className="text-2xl font-bold mb-4">Etwas ist schiefgelaufen</h1>
          <p className="text-muted-foreground mb-6">{this.state.error.message}</p>
          <Button onClick={this.reset}>Erneut versuchen</Button>
        </div>
      );
    }
    return this.props.children;
  }
}
```

**vitest-axe-Tests (3 Pages grün):**
- `App.test.tsx` (Landing): 0 violations
- `auth/__tests__/SignIn.test.tsx`: 0 violations
- `auth/__tests__/SignUp.test.tsx`: 0 violations

**Type-Augmentation für vitest-axe:**
- `apps/webapp/src/__tests__/vitest-axe.d.ts` (`interface Assertion { toHaveNoViolations(): void; }`)

## Definition of Done (alle DONE ✅)

- [x] React Router v7 mit 9 Routes (Landing, SignIn, SignUp, Onboarding, Discover, GroupDetail, ProductDetail, Profile, 404)
- [x] AuthGuard mit `requireOnboarded` + `returnTo`-Redirect
- [x] AppShell (Header + main + Footer + SkipToContent + CookieConsent + BetaBanner)
- [x] DiscoverPage mit Map+Sidebar+Bottom-Sheet
- [x] LandingPage mit Hero + 3 Features
- [x] ProfilePage mit User-Info + Logout
- [x] A11y: SkipToContent, ARIA, focus-visible, axe-core grün
- [x] ErrorBoundary mit Reset-Button + Sentry-Capture
- [x] 5 Tests für AppShell, 3 axe-Tests (Landing + SignIn + SignUp)
- [x] Quality-Gates: 188 Tests grün, typecheck + lint + build PASSED

## Backlog-Reference

- `docs/superpowers/issues/backlog-addendum.md`:
  - Welle 4-03: alle Subtasks DONE in MVP Phase 1-5 (Commits `75b5166d`, `3a213a76`, `f1fa8e05`)
  - Production-Hardening: #P.7 (Helmet-CSP) DONE
  - #P.10 (Pino-Log-Rotation) — TODO
