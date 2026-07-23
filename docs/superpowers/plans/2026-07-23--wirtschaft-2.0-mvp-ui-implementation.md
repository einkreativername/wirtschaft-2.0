# WIRtschaft 2.0 — MVP Webapp UI Implementation Plan

> **Created:** 2026-07-23
> **Spec:** `docs/superpowers/specs/2026-07-23--wirtschaft-2.0-mvp-ui-design.md`
> **Status:** Ready to execute
> **Estimated Effort:** 3-4 days solo
> **Approach:** TDD-Pattern (RED-GREEN-REFACTOR-COMMIT) per task, parallel agents where possible

## Project Intake

**Project Type:** Feature Addition to Existing System (MVP Webapp on existing Monorepo + Backend)

**Existing System:**
- Monorepo: `wirtschaft-2.0/` (pnpm-Workspaces)
- Backend: `apps/server/` (Express + Drizzle + 136 tests, all green)
- Webapp: `apps/webapp/` (React 19 + Vite 5 + TanStack Query 5, no design-system yet)
- DB: PostgreSQL 16 (`wirtschaft2` schema, 11 tables live)
- Dev infra: Colima + docker-compose + 192.168.1.154 host-network

**Feature Requirements:**
- Modern, minimalist, animated UI
- shadcn/ui + Material Symbols + Framer Motion
- Light + Dark theme with system-default + toggle
- 2 brand color tokens (Forest Green + Emerald) with runtime switch
- 7 pages: Landing, SignIn, SignUp, Onboarding-Wizard, Discover-Map, Group-Detail, Product-Detail, Profile
- i18n-ready (de primary, en placeholder)
- WCAG AA, Lighthouse Performance ≥ 80, Accessibility ≥ 90

**Success Metrics:**
- 80%+ test coverage for UI components
- 90+ E2E tests (Phase 6, separate plan)
- Bundle: Landing < 100KB, Discover < 400KB gzipped
- Lighthouse Performance ≥ 80, A11y ≥ 90

---

## Phasen-Übersicht

| Phase | Name | Tasks | Zeit | Status |
|-------|------|-------|------|--------|
| 1 | Foundation (Tailwind + Tokens + shadcn) | 8 | ~1 Tag | ⏳ |
| 2 | Routing + Auth | 6 | ~0.5 Tag | ⏳ |
| 3 | Onboarding-Wizard | 5 | ~0.5 Tag | ⏳ |
| 4 | Discover-Map (Hauptattraktion) | 9 | ~1.5 Tage | ⏳ |
| 5 | Detail-Pages + Profile | 5 | ~0.5 Tag | ⏳ |
| 6 | Polish + Lighthouse + A11y | 4 | ~0.5 Tag | ⏳ |
| **Total** | | **37 Tasks** | **~4 Tage** | |

---

## Phase 1: Foundation (Tailwind + Tokens + shadcn + Theme) [~1 Tag]

### Task 1.1: Tailwind CSS installieren + konfigurieren

**Files:**
- Modify: `apps/webapp/package.json`
- Modify: `apps/webapp/tailwind.config.ts` (create)
- Modify: `apps/webapp/postcss.config.js` (create)
- Modify: `apps/webapp/src/main.tsx`
- Create: `apps/webapp/src/theme/fonts.css`
- Test: `apps/webapp/src/__tests__/tailwind.test.ts` (smoke)

**Sub-Steps:**

- [ ] **Step 1: Install** — `pnpm add -D tailwindcss@^3.4 postcss autoprefifier tailwindcss-animate` in `apps/webapp`
- [ ] **Step 2: Config** — `tailwind.config.ts` mit Content-Patterns `['./index.html', './src/**/*.{ts,tsx}']`, theme-extend mit M3-Tokens, plugins `[tailwindcss-animate]`
- [ ] **Step 3: PostCSS** — `postcss.config.js` mit `tailwindcss`, `autoprefixer`
- [ ] **Step 4: CSS-File** — `apps/webapp/src/theme/index.css` mit `@tailwind base/components/utilities` + CSS-Var-Defaults
- [ ] **Step 5: Import** — `main.tsx` importiert `./theme/index.css`
- [ ] **Step 6: Test (RED)** — `tailwind.test.ts`: it('generates primary utility', () => { expect(document.querySelector('.text-primary')).toBeInTheDocument() })
- [ ] **Step 7: Run** — `pnpm --filter @wirtschaft/webapp test` → 1 passed
- [ ] **Step 8: Commit** — `chore(webapp): add tailwind v3 + postcss + tailwindcss-animate`

**Verification:** `pnpm build` OK, dev-Server zeigt `bg-primary` etc. wirksam.

---

### Task 1.2: Theme-Tokens (Light/Dark + M3-Generierung)

**Files:**
- Create: `apps/webapp/src/theme/tokens.css` (Light + Dark CSS-Vars)
- Create: `apps/webapp/src/theme/forest.css` (Brand Theme Forest)
- Create: `apps/webapp/src/theme/emerald.css` (Brand Theme Emerald)
- Modify: `apps/webapp/src/theme/index.css` (imports)
- Test: `apps/webapp/src/theme/__tests__/tokens.test.ts`

**Sub-Steps:**

- [ ] **Step 1: Light-Tokens** — `tokens.css` mit allen M3-Tokens (primary, secondary, surface, state, border, ring, radius, spacing) für Light-Mode
- [ ] **Step 2: Dark-Tokens** — `.dark`-Selector überschreibt Surface/Background-Tokens
- [ ] **Step 3: Forest-Brand** — `forest.css` setzt `data-brand="forest"` Primary auf `#347356` + abgeleitete Container/Foreground
- [ ] **Step 4: Emerald-Brand** — `emerald.css` setzt `data-brand="emerald"` Primary auf `#059669` + Ableitungen
- [ ] **Step 5: Test (RED)** — `tokens.test.ts`: 
  - it('light mode sets primary to forest green', ...)
  - it('dark mode sets surface to near-black', ...)
  - it('emerald brand overrides primary at runtime', ...)
- [ ] **Step 6: Run + GREEN** — alle 3 Tests pass
- [ ] **Step 7: Commit** — `feat(theme): M3-token-system with light/dark + forest/emerald brands`

---

### Task 1.3: Material Symbols Font einbinden

**Files:**
- Modify: `apps/webapp/index.html`
- Create: `apps/webapp/src/theme/icons.css` (utility classes für Icons)
- Test: `apps/webapp/src/__tests__/icons.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: preconnect** — `index.html` `<link rel="preconnect" href="https://fonts.googleapis.com">` + `fonts.gstatic.com`
- [ ] **Step 2: Font-Import** — `<link href=".../Material+Symbols+Outlined" rel="stylesheet">`
- [ ] **Step 3: Utility-CSS** — `.icon { font-family: 'Material Symbols Outlined'; font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24 }`
- [ ] **Step 4: Test (RED)** — `icons.test.tsx`: render `<span className="icon">add</span>`, expect textContent to be 'add' + className to contain 'icon'
- [ ] **Step 5: Commit** — `feat(icons): material symbols outlined font + utility class`

---

### Task 1.4: shadcn/ui Komponenten koppieren (manuell)

**Files:**
- Create: `apps/webapp/src/components/ui/button.tsx`
- Create: `apps/webapp/src/components/ui/card.tsx`
- Create: `apps/webapp/src/components/ui/input.tsx`
- Create: `apps/webapp/src/components/ui/label.tsx`
- Create: `apps/webapp/src/components/ui/skeleton.tsx`
- Create: `apps/webapp/src/components/ui/sonner.tsx` (toast)
- Create: `apps/webapp/src/components/ui/sheet.tsx`
- Create: `apps/webapp/src/components/ui/dialog.tsx`
- Create: `apps/webapp/src/components/ui/avatar.tsx`
- Create: `apps/webapp/src/components/ui/badge.tsx`
- Create: `apps/webapp/src/lib/cn.ts` (className merger)
- Test: per-component smoke tests in `__tests__/components/ui/`

**Sub-Steps:**

- [ ] **Step 1: cn-Helper** — `lib/cn.ts` mit `clsx + tailwind-merge` (install: `pnpm add clsx tailwind-merge`)
- [ ] **Step 2: Button** — kopiere von shadcn/ui, default/secondary/outline/ghost/destructive Variants, default/sm/lg/icon Sizes
- [ ] **Step 3: Card** — Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter
- [ ] **Step 4: Input + Label** — form-Inputs mit a11y
- [ ] **Step 5: Skeleton** — loading-placeholder
- [ ] **Step 6: Sonner (Toast)** — install `sonner`, Toaster-Komponente
- [ ] **Step 7: Sheet + Dialog** — slide-from-side + modal (für Detail-Drawer)
- [ ] **Step 8: Avatar + Badge** — user/group image, status-badge
- [ ] **Step 9: Tests (RED + GREEN)** — pro Komponente 1-2 smoke tests
- [ ] **Step 10: Commit** — `feat(ui): shadcn/ui core components (button, card, input, sheet, dialog, sonner, ...)`

---

### Task 1.5: Theme-Provider + Theme-Toggle + Brand-Toggle

**Files:**
- Create: `apps/webapp/src/components/theme/ThemeProvider.tsx`
- Create: `apps/webapp/src/components/theme/ThemeToggle.tsx`
- Create: `apps/webapp/src/components/theme/BrandToggle.tsx`
- Modify: `apps/webapp/src/main.tsx`
- Test: `apps/webapp/src/components/theme/__tests__/ThemeToggle.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Install** — `pnpm add next-themes`
- [ ] **Step 2: ThemeProvider** — wrappt App, setzt `class` (für dark), default `system`, persist in localStorage
- [ ] **Step 3: ThemeToggle** — 3-State (Light / Dark / System), animierter Sun/Moon-Icon-Wechsel
- [ ] **Step 4: BrandToggle** — 2-State (Forest / Emerald), setzt `data-brand` auf `<html>`
- [ ] **Step 5: Tests (RED + GREEN)** — click toggle, verify class/data-attribute change
- [ ] **Step 6: Commit** — `feat(theme): ThemeProvider + ThemeToggle (light/dark/system) + BrandToggle (forest/emerald)`

---

### Task 1.6: App-Shell (Sticky-Header + Container)

**Files:**
- Create: `apps/webapp/src/components/layout/AppShell.tsx`
- Test: `apps/webapp/src/components/layout/__tests__/AppShell.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Sticky-Header** — Logo links, Nav-Links mittig (Discover, Profile), Theme-Toggle + Brand-Toggle + User-Avatar rechts
- [ ] **Step 2: Blur-on-Scroll** — backdrop-blur-md + border when scrolled (useEffect + scroll listener)
- [ ] **Step 3: Container** — max-w-7xl mx-auto, p-4
- [ ] **Step 4: Test (RED + GREEN)** — render AppShell, expect header with logo + nav + theme-toggle
- [ ] **Step 5: Commit** — `feat(layout): AppShell with sticky-blur header + nav + theme-toggles`

---

### Task 1.7: Update `App.tsx` Placeholder mit App-Shell

**Files:**
- Modify: `apps/webapp/src/App.tsx`
- Test: `apps/webapp/src/__tests__/App.test.tsx` (update existing)

**Sub-Steps:**

- [ ] **Step 1: App.tsx** — wrap with ThemeProvider + AppShell, render placeholder content "WIRtschaft — MVP-Init"
- [ ] **Step 2: Test-Update** — existing test should still pass
- [ ] **Step 3: Commit** — `chore(webapp): wire AppShell + ThemeProvider in main App`

---

### Task 1.8: i18n Setup (Provider + Locale-Files)

**Files:**
- Create: `apps/webapp/src/i18n/config.ts`
- Create: `apps/webapp/src/i18n/locales/de/common.json`
- Create: `apps/webapp/src/i18n/locales/en/common.json` (placeholder)
- Modify: `apps/webapp/src/main.tsx`
- Test: `apps/webapp/src/i18n/__tests__/config.test.ts`

**Sub-Steps:**

- [ ] **Step 1: Install** — `pnpm add i18next react-i18next i18next-browser-languagedetector`
- [ ] **Step 2: Config** — `i18n/config.ts` mit `de` als default, `en` als fallback, `common.json` als namespace
- [ ] **Step 3: de-File** — initial: `{ "app": { "name": "WIRtschaft" }, "nav": { "discover": "Entdecken", "profile": "Profil" } }`
- [ ] **Step 4: en-File** — placeholder copy von de, später übersetzt
- [ ] **Step 5: Test (RED + GREEN)** — `useTranslation()` returns 'Entdecken' for `t('nav.discover')` in default-Locale
- [ ] **Step 6: Commit** — `feat(i18n): i18next setup with de + en locale files (en placeholder)`

---

## Phase 2: Routing + Auth [~0.5 Tag]

### Task 2.1: React Router v7 Setup

**Files:**
- Create: `apps/webapp/src/router.tsx`
- Modify: `apps/webapp/src/main.tsx`
- Test: `apps/webapp/src/__tests__/router.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Install** — `pnpm add react-router-dom@^7`
- [ ] **Step 2: Routes** — `/`, `/signin`, `/signup`, `/onboarding`, `/discover`, `/groups/:id`, `/products/:id`, `/me`
- [ ] **Step 3: AuthGuard** — wraps protected routes, redirects to `/signin` if not authed
- [ ] **Step 4: Test (RED + GREEN)** — render Router, navigate to `/discover` without auth → redirected
- [ ] **Step 5: Commit** — `feat(router): react-router v7 with auth-guarded routes`

---

### Task 2.2: API-Client (fetch-Wrapper + 401-Refresh)

**Files:**
- Create: `apps/webapp/src/lib/api.ts`
- Test: `apps/webapp/src/lib/__tests__/api.test.ts`

**Sub-Steps:**

- [ ] **Step 1: Test (RED)** — mock global.fetch, call api.request('/test'), expect fetch called with correct URL + Bearer-Header
- [ ] **Step 2: ApiClient-Klasse** — `request<T>(path, init)`, sets `credentials: 'include'`, attaches Bearer if accessToken set
- [ ] **Step 3: 401-Refresh** — bei 401 (außer /auth/*), call /auth/refresh (Cookie), bei success retry, bei fail throw + AuthContext.logout()
- [ ] **Step 4: ApiError-Klasse** — message, status, code
- [ ] **Step 5: Tests (GREEN)** — 4-5 Tests: success, 401-with-refresh, 401-refresh-fail, network-error, custom-headers
- [ ] **Step 6: Commit** — `feat(api): api-client with bearer + 401-refresh + ApiError`

---

### Task 2.3: AuthContext (User + AccessToken)

**Files:**
- Create: `apps/webapp/src/lib/auth-context.tsx`
- Test: `apps/webapp/src/lib/__tests__/auth-context.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Test (RED)** — render `<AuthProvider>` mit mocked api, call `useAuth().login(...)`, expect user + accessToken set
- [ ] **Step 2: AuthContext** — `{user, accessToken, isLoading, login, logout, refreshUser}`
- [ ] **Step 3: Silent-Refresh** — on mount, try `/auth/refresh` to restore session from cookie
- [ ] **Step 4: Login-Flow** — POST /auth/login → set user + accessToken
- [ ] **Step 5: Logout-Flow** — POST /auth/logout + clear state
- [ ] **Step 6: Tests (GREEN)** — 4-5 Tests
- [ ] **Step 7: Commit** — `feat(auth): AuthContext with silent-refresh + login/logout`

---

### Task 2.4: SignIn-Page

**Files:**
- Create: `apps/webapp/src/pages/auth/SignIn.tsx`
- Test: `apps/webapp/src/pages/auth/__tests__/SignIn.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Install** — `pnpm add react-hook-form @hookform/resolvers`
- [ ] **Step 2: Schema** — zod schema: email (min 1, valid), password (min 8)
- [ ] **Step 3: Form** — react-hook-form + zodResolver, inline-errors
- [ ] **Step 4: Submit** — apiClient.post('/auth/login', {email, password}), on success AuthContext.login + navigate('/onboarding' if !onboarded else '/discover')
- [ ] **Step 5: Layout** — AuthShell (centered-card, max-w-400, logo + headline + form + "→ Registrieren"-Link)
- [ ] **Step 6: Animations** — fade-in via motion.div
- [ ] **Step 7: Tests (RED + GREEN)** — 3-4 Tests: render, validation-error, submit-success, submit-error
- [ ] **Step 8: Commit** — `feat(auth): SignIn-page with form-validation + animations`

---

### Task 2.5: SignUp-Page

**Files:**
- Create: `apps/webapp/src/pages/auth/SignUp.tsx`
- Test: `apps/webapp/src/pages/auth/__tests__/SignUp.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Schema** — zod: email, password (min 8), firstName (min 1)
- [ ] **Step 2: Form** — react-hook-form
- [ ] **Step 3: Submit** — apiClient.post('/auth/register', ...), on success → AuthContext.login + navigate('/onboarding')
- [ ] **Step 4: Layout** — same as SignIn
- [ ] **Step 5: Tests (RED + GREEN)** — 3 Tests
- [ ] **Step 6: Commit** — `feat(auth): SignUp-page with registration-flow`

---

### Task 2.6: Update `App.tsx` mit RouterProvider + AuthProvider

**Files:**
- Modify: `apps/webapp/src/App.tsx`
- Test: `apps/webapp/src/__tests__/App.test.tsx` (update)

**Sub-Steps:**

- [ ] **Step 1: Wrap** — ThemeProvider → QueryClientProvider → AuthProvider → RouterProvider
- [ ] **Step 2: Test-Update** — existing test should still pass
- [ ] **Step 3: Commit** — `chore(webapp): wire AuthProvider + RouterProvider in main App`

---

## Phase 3: Onboarding-Wizard [~0.5 Tag]

### Task 3.1: Onboarding-Wizard Shell + Progress

**Files:**
- Create: `apps/webapp/src/pages/onboarding/OnboardingWizard.tsx`
- Test: `apps/webapp/src/pages/onboarding/__tests__/OnboardingWizard.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: URL-SearchParams** — `?step=1` (default 1), `?role=`, `?subcategory=`, `?name=`, etc.
- [ ] **Step 2: Step-State** — derived from URL, navigate via setSearchParams
- [ ] **Step 3: Progress-Bar** — shadcn Progress, animated width via motion.div
- [ ] **Step 4: AnimatePresence** — step-transition: slide-left/right je nach direction
- [ ] **Step 5: Test (RED + GREEN)** — 2-3 Tests: render, navigate to step 2, back to step 1
- [ ] **Step 6: Commit** — `feat(onboarding): wizard shell with step-transitions + URL-state`

---

### Task 3.2: RoleStep (Schritt 1)

**Files:**
- Create: `apps/webapp/src/components/onboarding/RoleStep.tsx`
- Test: `apps/webapp/src/components/onboarding/__tests__/RoleStep.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: 3-Karten** — Consumer / Municipal / Business mit Material-Symbol-Icons + animation scale 0.97 on click
- [ ] **Step 2: Selection** — setSearchParams `?role=CONSUMER` etc.
- [ ] **Step 3: Business-Subcategory** — wenn BUSINESS: conditional reveal Select mit BUSINESS_SUBCATEGORIES aus shared
- [ ] **Step 4: Weiter-Button** — disabled until role selected, onClick navigates to step 2
- [ ] **Step 5: Tests (RED + GREEN)** — 3-4 Tests
- [ ] **Step 6: Commit** — `feat(onboarding): RoleStep with 3-cards + business-subcategory`

---

### Task 3.3: ProfileStep (Schritt 2)

**Files:**
- Create: `apps/webapp/src/components/onboarding/ProfileStep.tsx`
- Test: `apps/webapp/src/components/onboarding/__tests__/ProfileStep.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Form** — name (min 2), description (optional), coverImageUrl (optional)
- [ ] **Step 2: Validation** — react-hook-form + zod
- [ ] **Step 3: State** — URL searchparams + setSearchParams
- [ ] **Step 4: Weiter + Back** — back navigates to step 1, weiter to step 3
- [ ] **Step 5: Tests (RED + GREEN)** — 2-3 Tests
- [ ] **Step 6: Commit** — `feat(onboarding): ProfileStep with form-validation`

---

### Task 3.4: LocationStep (Schritt 3)

**Files:**
- Create: `apps/webapp/src/components/onboarding/LocationStep.tsx`
- Test: `apps/webapp/src/components/onboarding/__tests__/LocationStep.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: PLZ-Input** — debounced (300ms), autocomplete via `apiClient.get('/geocode?q=PLZ')`, dropdown mit Top-5 results
- [ ] **Step 2: Selection** — on select, set lat/lng in URL searchparams
- [ ] **Step 3: Preview** — "Mein Standort: Demmin, MV" mit Map-Pin-Icon
- [ ] **Step 4: Radius-Slider** — 10-100km, default 50, shadcn Slider
- [ ] **Step 5: Submit** — POST /groups (mit type/name/subcategory/address/lat/lng), on success update user + navigate('/discover')
- [ ] **Step 6: Tests (RED + GREEN)** — 3-4 Tests mit MSW für /geocode
- [ ] **Step 7: Commit** — `feat(onboarding): LocationStep with geocoding-autocomplete + radius-slider`

---

### Task 3.5: Onboarding-Finalize (Backend-Hook)

**Files:**
- Modify: `apps/webapp/src/lib/auth-context.tsx`
- Test: `apps/webapp/src/lib/__tests__/auth-context.test.tsx` (update)

**Sub-Steps:**

- [ ] **Step 1: After-Register** — AuthContext erkennt onboarded-status aus user, redirect zu /onboarding wenn false
- [ ] **Step 2: After-Onboarding** — refreshUser() um onboarded=true zu holen
- [ ] **Step 3: Test-Update** — register → onboarded false, complete wizard → onboarded true
- [ ] **Step 4: Commit** — `feat(onboarding): auth-context tracks onboarded-state + redirect`

---

## Phase 4: Discover-Map (Hauptattraktion) [~1.5 Tage]

### Task 4.1: MapLibre + react-map-gl installieren + Base-Setup

**Files:**
- Modify: `apps/webapp/package.json`
- Create: `apps/webapp/src/components/map/MapView.tsx`
- Test: `apps/webapp/src/components/map/__tests__/MapView.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Install** — `pnpm add maplibre-gl react-map-gl` + types
- [ ] **Step 2: Test (RED)** — render MapView mit mock refs, expect canvas mounted
- [ ] **Step 3: MapView** — initial viewState (center: 53.9/13.05 = Demmin, zoom: 9), mapStyle: OpenFreeMap Liberty, `reuseMaps`
- [ ] **Step 4: Lazy-Load** — MapView nur via `React.lazy()` in DiscoverPage laden (Bundle-Splitting)
- [ ] **Step 5: Test (GREEN)** — render without errors
- [ ] **Step 6: Commit** — `feat(map): MapView with maplibre-gl + openfreemap style (lazy-loaded)`

---

### Task 4.2: useGeolocation Hook

**Files:**
- Create: `apps/webapp/src/lib/use-geolocation.ts`
- Test: `apps/webapp/src/lib/__tests__/use-geolocation.test.ts`

**Sub-Steps:**

- [ ] **Step 1: Test (RED)** — mock navigator.geolocation, render hook, expect lat/lng set on success
- [ ] **Step 2: Hook** — `useGeolocation()` returns `{lat, lng, error, loading}`, request on mount
- [ ] **Step 3: Fallback** — wenn permission denied, fallback auf 53.9/13.05 (Demmin-Default)
- [ ] **Step 4: Test (GREEN)** — 3 Tests: success, denied, loading
- [ ] **Step 5: Commit** — `feat(hooks): useGeolocation with permission-fallback`

---

### Task 4.3: DiscoverPage Shell

**Files:**
- Create: `apps/webapp/src/pages/discover/DiscoverPage.tsx`
- Test: `apps/webapp/src/pages/discover/__tests__/DiscoverPage.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Split-View** — Desktop: Map 60% links, Sidebar 40% rechts; Mobile: Map fullscreen + Bottom-Sheet
- [ ] **Step 2: State** — useSearchParams für lat/lng/radius/types
- [ ] **Step 3: Data-Fetch** — useQuery(['discover', params], () => api.request('/discover?...'))
- [ ] **Step 4: Loading-State** — Skeleton-Cards in Sidebar
- [ ] **Step 5: Error-State** — Toast via Sonner
- [ ] **Step 6: Tests (RED + GREEN)** — 3 Tests
- [ ] **Step 7: Commit** — `feat(discover): DiscoverPage with split-view + useQuery`

---

### Task 4.4: PinLayer (Map-Pins mit Spring-Animation)

**Files:**
- Create: `apps/webapp/src/components/map/PinLayer.tsx`
- Test: `apps/webapp/src/components/map/__tests__/PinLayer.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Marker** — react-map-gl `<Marker>` mit `motion.div` als children
- [ ] **Step 2: Pin-Design** — circular pin mit Subcategory-Icon (Material Symbols), primary-color, weißer Border
- [ ] **Step 3: Pop-In** — `motion.div` mit `initial={{ scale: 0, y: -20 }}`, `animate={{ scale: 1, y: 0 }}`, transition spring stiffness 200
- [ ] **Step 4: Stagger** — delay = index * 0.05s
- [ ] **Step 5: Hover** — `whileHover={{ scale: 1.15 }}`
- [ ] **Step 6: Click** — ruft onPinClick(pin) callback
- [ ] **Step 7: Tests (RED + GREEN)** — 3 Tests
- [ ] **Step 8: Commit** — `feat(map): PinLayer with spring-pop-in + stagger + hover-scale`

---

### Task 4.5: DiscoverSidebar mit Result-Cards

**Files:**
- Create: `apps/webapp/src/pages/discover/DiscoverSidebar.tsx`
- Create: `apps/webapp/src/pages/discover/ResultCard.tsx`
- Test: `apps/webapp/src/pages/discover/__tests__/DiscoverSidebar.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Stagger-Container** — `motion.div` mit `staggerChildren: 0.05`
- [ ] **Step 2: ResultCard** — Card mit Subcategory-Icon, Name, Distance-Badge, Verification-Icon
- [ ] **Step 3: Hover-Lift** — `whileHover={{ y: -2 }}`, transition spring
- [ ] **Step 4: Click** — bei Group: navigate /groups/:id, bei Product: navigate /products/:id (oder open DetailDrawer)
- [ ] **Step 5: Empty-State** — "Keine Ergebnisse im Umkreis"
- [ ] **Step 6: Tests (RED + GREEN)** — 3-4 Tests
- [ ] **Step 7: Commit** — `feat(discover): Sidebar with stagger-Cards + hover-lift`

---

### Task 4.6: Filter-Toolbar (Type, Subcategory, Radius)

**Files:**
- Create: `apps/webapp/src/pages/discover/FilterToolbar.tsx`
- Test: `apps/webapp/src/pages/discover/__tests__/FilterToolbar.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Type-Toggle** — Checkbox oder ToggleGroup: Groups / Products
- [ ] **Step 2: Subcategory-Select** — shadcn Select mit BUSINESS_SUBCATEGORIES (nur wenn type=groups)
- [ ] **Step 3: Radius-Slider** — 10-100km, default 50
- [ ] **Step 4: State** — useSearchParams (URL-driven)
- [ ] **Step 5: Layout-Reorder** — Result-Cards reorder via `layout`-Prop (FLIP)
- [ ] **Step 6: Tests (RED + GREEN)** — 3 Tests
- [ ] **Step 7: Commit** — `feat(discover): FilterToolbar with type/subcategory/radius`

---

### Task 4.7: DetailDrawer (Klick-Pin → Detail)

**Files:**
- Create: `apps/webapp/src/components/map/DetailDrawer.tsx`
- Test: `apps/webapp/src/components/map/__tests__/DetailDrawer.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: shadcn-Sheet** — slide-from-right (Desktop) / bottom (Mobile) responsive
- [ ] **Step 2: AnimatePresence** — conditional render, motion.aside spring-in
- [ ] **Step 3: Content** — Group/Product-Card-Content + "Mehr Info" Link → /groups/:id
- [ ] **Step 4: Close-Button** — Icon-Button (X) + ESC-Key + Click-Outside
- [ ] **Step 5: Tests (RED + GREEN)** — 3 Tests: open, close-via-button, close-via-ESC
- [ ] **Step 6: Commit** — `feat(map): DetailDrawer with slide-from-right + ESC-close`

---

### Task 4.8: User-Location-Indicator (Pulse-Animation)

**Files:**
- Create: `apps/webapp/src/components/map/UserLocationMarker.tsx`
- Test: `apps/webapp/src/components/map/__tests__/UserLocationMarker.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Marker** — react-map-gl `<Marker>` mit pulsierendem blauen Punkt
- [ ] **Step 2: Pulse** — CSS-Animation `@keyframes pulse` (2s infinite, scale 1 → 1.5, opacity 0.6 → 0)
- [ ] **Step 3: Test (RED + GREEN)** — render mit geolocation, expect marker + animation
- [ ] **Step 4: Commit** — `feat(map): UserLocationMarker with CSS-pulse`

---

### Task 4.9: Mobile Bottom-Sheet (drag-to-expand)

**Files:**
- Create: `apps/webapp/src/components/map/DiscoverBottomSheet.tsx`
- Modify: `apps/webapp/src/pages/discover/DiscoverPage.tsx` (responsive)
- Test: `apps/webapp/src/components/map/__tests__/DiscoverBottomSheet.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Responsive** — bei `<lg`: Map fullscreen, Bottom-Sheet mit Drag-Handle
- [ ] **Step 2: Drag-Logic** — `react-draggable` oder `framer-motion drag="y"` für expand/collapse
- [ ] **Step 3: States** — collapsed (20vh), half (50vh), expanded (90vh)
- [ ] **Step 4: Content** — gleicher Inhalt wie Desktop-Sidebar
- [ ] **Step 5: Tests (RED + GREEN)** — 2 Tests: collapsed-default, expand-on-drag
- [ ] **Step 6: Commit** — `feat(map): DiscoverBottomSheet with drag-to-expand (mobile)`

---

## Phase 5: Detail-Pages + Profile [~0.5 Tag]

### Task 5.1: GroupDetail-Page

**Files:**
- Create: `apps/webapp/src/pages/groups/GroupDetail.tsx`
- Test: `apps/webapp/src/pages/groups/__tests__/GroupDetail.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Data-Fetch** — useQuery(['group', id], () => api.get(`/groups/${id}`))
- [ ] **Step 2: Layout** — Hero (Cover-Image), Logo + Name + Subcategory-Badge + Verification-Badge, Tabs (Info/Produkte/Team)
- [ ] **Step 3: Animations** — fade-in on load, stagger für Tab-Content
- [ ] **Step 4: IDOR-Safe** — Member-Liste nur sichtbar wenn user in group (per Service geprüft)
- [ ] **Step 5: Tests (RED + GREEN)** — 3 Tests
- [ ] **Step 6: Commit** — `feat(groups): GroupDetail-page with hero + tabs`

---

### Task 5.2: ProductDetail-Page

**Files:**
- Create: `apps/webapp/src/pages/products/ProductDetail.tsx`
- Test: `apps/webapp/src/pages/products/__tests__/ProductDetail.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Data-Fetch** — useQuery(['product', id], () => api.get(`/products/${id}`))
- [ ] **Step 2: Layout** — Image-Gallery + Preis + Einheit + Stock-Badge + Group-Card-Verlinkung
- [ ] **Step 3: "In den Warenkorb"-Button** — disabled in MVP (Phase 5+)
- [ ] **Step 4: "Ähnliche Produkte in der Nähe"** — Map-Discovery-Query mit gleicher category, radius 30km
- [ ] **Step 5: Tests (RED + GREEN)** — 2-3 Tests
- [ ] **Step 6: Commit** — `feat(products): ProductDetail-page with gallery + similar-products`

---

### Task 5.3: ProfilePage

**Files:**
- Create: `apps/webapp/src/pages/me/ProfilePage.tsx`
- Test: `apps/webapp/src/pages/me/__tests__/ProfilePage.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Data-Fetch** — useQuery(['me'], () => api.get('/auth/me'))
- [ ] **Step 2: Layout** — Avatar + Name + Email + Primary-Group-Switcher
- [ ] **Step 3: Notification-Settings** — Toggle-List (placeholder)
- [ ] **Step 4: Theme-Preferences** — Theme-Toggle + Brand-Toggle inlined
- [ ] **Step 5: Logout-Button** — useAuth().logout() + navigate('/')
- [ ] **Step 6: Tests (RED + GREEN)** — 3 Tests
- [ ] **Step 7: Commit** — `feat(me): ProfilePage with avatar + primary-group-switcher + logout`

---

### Task 5.4: Primary-Group-Switcher (Multi-Rolle)

**Files:**
- Create: `apps/webapp/src/components/me/PrimaryGroupSwitcher.tsx`
- Test: `apps/webapp/src/components/me/__tests__/PrimaryGroupSwitcher.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Data** — useQuery(['me', 'groups'], () => api.get('/groups/me'))
- [ ] **Step 2: Select** — shadcn Select mit allen Groups
- [ ] **Step 3: Switch** — PATCH /user-groups/:id mit isPrimary=true (DB-Constraint beachten)
- [ ] **Step 4: Tests (RED + GREEN)** — 2 Tests
- [ ] **Step 5: Commit** — `feat(me): PrimaryGroupSwitcher for multi-role users`

---

### Task 5.5: Landing-Page Polish

**Files:**
- Modify: `apps/webapp/src/pages/Landing.tsx` (replace placeholder)
- Test: `apps/webapp/src/pages/__tests__/Landing.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Hero** — h1 + Subheadline + 2 CTAs (Registrieren, Karte ansehen)
- [ ] **Step 2: Feature-Cards** — 3 Cards mit IntersectionObserver-triggered stagger
- [ ] **Step 3: Layout** — max-w-7xl, viel Whitespace
- [ ] **Step 4: Animations** — fade-in hero, stagger features
- [ ] **Step 5: Tests (RED + GREEN)** — 2 Tests
- [ ] **Step 6: Commit** — `feat(landing): polished hero + feature-cards with stagger`

---

## Phase 6: Polish + Lighthouse + A11y [~0.5 Tag]

### Task 6.1: Error-Boundary

**Files:**
- Create: `apps/webapp/src/components/ErrorBoundary.tsx`
- Test: `apps/webapp/src/components/__tests__/ErrorBoundary.test.tsx`

**Sub-Steps:**

- [ ] **Step 1: Class-Component** — `componentDidCatch`, render fallback
- [ ] **Step 2: Fallback-UI** — "Etwas ist schiefgelaufen" + Reset-Button
- [ ] **Step 3: Wrap** — wrappt RouterProvider in main.tsx
- [ ] **Step 4: Tests (RED + GREEN)** — 2 Tests
- [ ] **Step 5: Commit** — `feat(ui): ErrorBoundary with reset-button`

---

### Task 6.2: A11y-Pass (Keyboard-Nav, Focus-States, ARIA)

**Files:**
- Modify: alle Page-Komponenten
- Test: extend existing tests with `axe-core`

**Sub-Steps:**

- [ ] **Step 1: Tab-Order** — sicherstellen dass alle interaktiven Elemente per Tab erreichbar
- [ ] **Step 2: Focus-Ring** — shadcn-default nutzt `ring-2 ring-ring ring-offset-2`, verifizieren
- [ ] **Step 3: ARIA-Labels** — Icon-Buttons brauchen aria-label
- [ ] **Step 4: Form-Validation-ARIA** — aria-invalid + aria-describedby
- [ ] **Step 5: Color-Contrast** — prüfen alle Token-Kombinationen WCAG AA
- [ ] **Step 6: Tests** — axe-core in jedem Page-Test
- [ ] **Step 7: Commit** — `chore(a11y): keyboard-nav, focus-states, ARIA-labels, color-contrast`

---

### Task 6.3: Performance-Pass (Code-Splitting, Font-Loading)

**Files:**
- Modify: `apps/webapp/src/router.tsx` (lazy Loading)
- Modify: `apps/webapp/index.html` (font preconnect)
- Test: `apps/webapp/src/__tests__/bundle.test.ts`

**Sub-Steps:**

- [ ] **Step 1: Lazy-Routes** — alle Page-Komponenten via `React.lazy()` + Suspense-Fallback (Skeleton)
- [ ] **Step 2: Preconnect** — `index.html` hat bereits preconnect (Task 1.3), verify
- [ ] **Step 3: Display-Swap** — Google-Fonts mit `display=swap`
- [ ] **Step 4: Bundle-Analyse** — `pnpm build` + check dist/assets
- [ ] **Step 5: Tests** — bundle.test.ts: Landing < 100KB, Discover < 400KB gzipped
- [ ] **Step 6: Commit** — `chore(perf): lazy-routes + font-display-swap`

---

### Task 6.4: Lighthouse-Run + Polish

**Files:**
- keine Code-Changes (verifikation)

**Sub-Steps:**

- [ ] **Step 1: Build** — `pnpm build` (production)
- [ ] **Step 2: Preview** — `pnpm preview` (server läuft lokal)
- [ ] **Step 3: Lighthouse** — Chrome DevTools → Lighthouse, run auf Landing + Discover
- [ ] **Step 4: Targets** — Performance ≥ 80, Accessibility ≥ 90, Best Practices ≥ 90
- [ ] **Step 5: Fix** — wenn unter Target, schreibe Fix-Tasks
- [ ] **Step 6: Commit** — (nur wenn Fixes nötig)

---

## Quality-Gates (per Commit + global)

Jeder Commit triggert:
- [ ] `pnpm typecheck` — TypeScript strict, alle 3 packages
- [ ] `pnpm lint` — ESLint, 0 warnings
- [ ] `pnpm test` — alle Tests grün
- [ ] `pnpm build` — server + webapp OK

Global (am Ende jeder Phase):
- [ ] `pnpm test` — alle Tests grün (server + webapp)
- [ ] Bundle-Size-Check: Landing < 100KB, Discover < 400KB gzipped
- [ ] Lighthouse (Phase 6)

---

## Risk + Mitigation

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| **MapLibre bundle bloat** (290KB) | High | Medium | Lazy-load via `React.lazy()`, route-splitting |
| **Vitest parallel issues mit shared DB** | Low (already fixed) | Low | fileParallelism: false (bereits in Phase 1 fix) |
| **shadcn/ui theme-incompatibility** | Low | Low | shadcn unterstützt CSS-Vars out-of-the-box |
| **Framer Motion bundle (~50KB)** | Medium | Low | Lazy-Loading optional, tree-shakeable |
| **i18n-key-drift** | Medium | Low | Convention: `domain.subdomain.key`, eslint-rule optional |
| **TypeScript $type() cast issues** | Low | Low | bewährtes Pattern aus Backend (siehe `as never`) |
| **Material Symbols FOUC** | Medium | Medium | font-display: swap + preconnect + system-icon-fallback |
| **Dark-Mode color-contrast failures** | Medium | High | M3 generiert konsistente Tokens, axe-core in Tests |

---

## Parallel-Execution-Plan (subagent-empfohlen)

Falls du Subagents nutzen willst (superpower-10x), kannst du das hier parallelisieren:

| Agent | Tasks | Parallel mit |
|-------|-------|--------------|
| Agent A (Foundation) | 1.1-1.5 | — (sequenziell) |
| Agent B (Routing+Auth) | 2.1-2.6 | abhängig von A.1 (router.tsx) |
| Agent C (Onboarding) | 3.1-3.5 | abhängig von B (AuthContext) |
| Agent D (Discover-Map) | 4.1-4.9 | abhängig von B (api.ts) + A (Theme-Tokens) |
| Agent E (Detail-Pages) | 5.1-5.5 | abhängig von B (AuthContext) |
| Agent F (Polish) | 6.1-6.4 | abhängig von allen vorherigen |

**Empfehlung**: Solo ausführen, weil:
1. Subagent-Context wird durch Spec + Plan schon ~50KB groß
2. Viele cross-dependencies (Theme-Tokens → alle Pages)
3. Du kennst dein Projekt besser als jedes Subagent

Falls Subagent: max 2 parallel (B+D z.B.), nicht mehr.

---

## Success-Checklist (am Ende)

- [ ] Alle 37 Tasks completed + committed
- [ ] `pnpm test` zeigt 200+ Tests grün (server 136 + webapp 60+)
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm build` clean
- [ ] Bundle-Sizes eingehalten (Landing < 100KB, Discover < 400KB)
- [ ] Lighthouse Performance ≥ 80, A11y ≥ 90 (auf Landing + Discover)
- [ ] WCAG AA: Keyboard-Nav funktioniert, Screen-Reader-freundlich
- [ ] Manual-Test-Flow: Signup → Onboarding → Discover-Map → Group-Detail
- [ ] Mobile-Test: Bottom-Sheet drag funktioniert, Map touch-zoom funktioniert
- [ ] Dark-Mode-Switch animiert smooth, Brand-Switch ändert Primary ohne Reload

---

## Out-of-Scope (separate Pläne)

- E2E-Tests (Playwright) — separater Plan, Phase 6 des MVP-Discovery-Plans
- PWA + Offline-First — Welle 4
- Cart + Checkout + Stripe — Welle 5
- Direct-Messaging — Welle 4
- Push-Notifications — Welle 4
- Marketing-Landing-Page (mit Video) — Welle 6
- Admin-Dashboard — Welle 6

---

## Next-Action

Wenn du das go gibst, starte ich mit **Task 1.1 (Tailwind installieren)** und arbeite die Tasks der Reihe nach durch, mit Commit nach jedem Task. Sag Bescheid wenn du:
- Die ganze Liste als einen einzigen Branch-Commit willst
- Subagent-Parallelisierung willst
- Bei einem bestimmten Task starten willst (z.B. direkt mit Discover-Map)
