# Welle 4 Plan 03: Routing + Role-Guards + Layouts

> **Status:** Draft | **Repo:** wirtschaft-webapp | **Aufwand:** 1 Tag
> **Spec:** `docs/superpowers/specs/welle-4/README.md`

## Goal

React-Router v6 mit verschachteltem Routing, Role-Guards, Layouts pro Rolle.

## Architecture

```
src/router.tsx                       # Router-Config
src/components/auth/
├── RequireAuth.tsx                  # Protected-Route-Wrapper
├── RoleGuard.tsx                    # Role-basierter Guard
└── __tests__/
src/components/layout/
├── AppLayout.tsx                    # Global-Layout (Header, BottomNav, Footer)
├── ConsumerShell.tsx                # Consumer-spezifisches Layout
├── ProducerShell.tsx                # Producer-Layout mit Sidebar
├── AdminShell.tsx                   # Admin-Layout
└── __tests__/
src/components/nav/
├── BottomNav.tsx                    # Mobile-Bottom-Nav
├── Sidebar.tsx                      # Desktop-Sidebar
└── Header.tsx                       # Header mit User-Menu
```

## Task 1: Router-Setup

**Files:**
- Create: `src/router.tsx`
- Create: `src/router.test.tsx`

**router.tsx (Skizze):**
```typescript
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { ConsumerShell } from './components/layout/ConsumerShell';
import { ProducerShell } from './components/layout/ProducerShell';
import { AdminShell } from './components/layout/AdminShell';
import { RequireAuth } from './components/auth/RequireAuth';
import { RoleGuard } from './components/auth/RoleGuard';

import { HomePage } from './pages/home/HomePage';
import { SignInPage } from './pages/auth/SignInPage';
import { SignUpPage } from './pages/auth/SignUpPage';
import { OnboardingPage } from './pages/onboarding/OnboardingPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'signin', element: <SignInPage /> },
      { path: 'signup', element: <SignUpPage /> },
      { path: 'onboarding', element: <RequireAuth><OnboardingPage /></RequireAuth> },
      // Consumer-Routes
      {
        path: 'consumer',
        element: <RequireAuth><RoleGuard role={['CONSUMER', 'ADMIN']}><ConsumerShell /></RoleGuard></RequireAuth>,
        children: [
          { index: true, element: <ConsumerHome /> },
          { path: 'products', element: <ProductsBrowser /> },
          { path: 'products/:id', element: <ProductDetail /> },
          { path: 'cart', element: <CartPage /> },
          { path: 'checkout', element: <CheckoutPage /> },
          { path: 'orders', element: <OrdersList /> },
          { path: 'orders/:id', element: <OrderDetail /> },
        ],
      },
      // Producer-Routes
      {
        path: 'producer',
        element: <RequireAuth><RoleGuard role={['PRODUCER', 'ADMIN']}><ProducerShell /></RoleGuard></RequireAuth>,
        children: [
          { index: true, element: <ProducerDashboard /> },
          { path: 'products', element: <ProductsManagement /> },
          { path: 'products/:id', element: <ProductEdit /> },
          { path: 'offers', element: <OffersManagement /> },
          { path: 'orders', element: <OrdersKanban /> },
          { path: 'pickup-locations', element: <PickupLocations /> },
          { path: 'pickup-locations/:id', element: <PickupLocationDetail /> },
          { path: 'pickup-locations/new', element: <NewPickupLocation /> },
          { path: 'statistics', element: <Statistics /> },
        ],
      },
      // Admin-Routes
      {
        path: 'admin',
        element: <RequireAuth><RoleGuard role={['ADMIN']}><AdminShell /></RoleGuard></RequireAuth>,
        children: [
          { index: true, element: <AdminDashboard /> },
          { path: 'users', element: <UserManagement /> },
          { path: 'producers', element: <ProducerManagement /> },
          { path: 'producers/:id/verification', element: <ProducerVerification /> },
          { path: 'products', element: <ProductModeration /> },
          { path: 'pickup-locations', element: <PickupLocationModeration /> },
          { path: 'beta-signups', element: <BetaSignups /> },
          { path: 'media', element: <MediaLibrary /> },
          { path: 'settings', element: <PlatformSettings /> },
        ],
      },
      // Profile
      {
        path: 'profile',
        element: <RequireAuth><AppLayout /></RequireAuth>,
        children: [
          { index: true, element: <ProfilePage /> },
        ],
      },
      // Catch-all
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
```

**Tests:**
- /signin → SignInPage renders
- /consumer ohne Auth → redirect to /signin
- /admin mit CONSUMER-Rolle → 403 page
- /* (404) → redirect to /

## Task 2: RequireAuth

**Files:**
- Create: `src/components/auth/RequireAuth.tsx`
- Create: `src/components/auth/__tests__/RequireAuth.test.tsx`

**RequireAuth.tsx (Skizze):**
```typescript
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import type { ReactNode } from 'react';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <div>Loading…</div>;
  }

  if (!user) {
    return <Navigate to={`/signin?returnTo=${encodeURIComponent(location.pathname)}`} replace />;
  }

  return <>{children}</>;
}
```

**Tests:**
- not authenticated: redirects to /signin
- isLoading=true: shows Loading
- authenticated: renders children

## Task 3: RoleGuard

**Files:**
- Create: `src/components/auth/RoleGuard.tsx`
- Create: `src/components/auth/__tests__/RoleGuard.test.tsx`

**RoleGuard.tsx (Skizze):**
```typescript
import { Navigate } from 'react-router-dom';
import { useAuth, type UserRole } from '@/lib/auth';
import type { ReactNode } from 'react';

export function RoleGuard({ role, children }: { role: UserRole | UserRole[]; children: ReactNode }) {
  const { user } = useAuth();
  const allowedRoles = Array.isArray(role) ? role : [role];

  if (!user) return <Navigate to="/signin" replace />;
  if (!allowedRoles.includes(user.role)) {
    return <div className="p-8 text-center">
      <h1>403 — Forbidden</h1>
      <p>Diese Seite ist nur für {allowedRoles.join(', ')} verfügbar.</p>
    </div>;
  }

  return <>{children}</>;
}
```

**Tests:**
- user.role matches: renders children
- user.role doesn't match: shows 403
- not authenticated: redirects to /signin

## Task 4: AppLayout + RoleLayouts

**Files:**
- Create: `src/components/layout/AppLayout.tsx`
- Create: `src/components/layout/ConsumerShell.tsx`
- Create: `src/components/layout/ProducerShell.tsx`
- Create: `src/components/layout/AdminShell.tsx`
- Create: `src/components/nav/Header.tsx`
- Create: `src/components/nav/BottomNav.tsx`
- Create: `src/components/nav/Sidebar.tsx`

**AppLayout.tsx (Skizze):**
```typescript
import { Outlet } from 'react-router-dom';
import { Header } from '../nav/Header';
import { BottomNav } from '../nav/BottomNav';
import { OfflineIndicator } from '../pwa/OfflineIndicator';

export function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 pb-16 md:pb-0">
        <Outlet />
      </main>
      <BottomNav />
      <OfflineIndicator />
    </div>
  );
}
```

**Header.tsx (Skizze):**
```typescript
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { LogOut, User } from 'lucide-react';

export function Header() {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <header className="bg-white border-b border-gray-200 px-4 py-3 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <Link to="/" className="text-xl font-bold text-primary">
          WIRtschaft
        </Link>
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Avatar>
                {user.image ? <AvatarImage src={user.image} /> : <AvatarFallback>{user.firstName[0]}</AvatarFallback>}
              </Avatar>
              <Button variant="ghost" size="icon" onClick={() => navigate('/profile')}>
                <User className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={logout}>
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => navigate('/signin')}>{t('auth.signin')}</Button>
              <Button onClick={() => navigate('/signup')}>{t('auth.signup')}</Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
```

**BottomNav.tsx (Skizze — Mobile):**
```typescript
import { NavLink } from 'react-router-dom';
import { Home, Search, ShoppingCart, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function BottomNav() {
  const { t } = useTranslation();
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t z-40">
      <div className="flex justify-around py-2">
        <BottomNavItem to="/" icon={Home} label={t('nav.home')} />
        <BottomNavItem to="/consumer/products" icon={Search} label={t('nav.search')} />
        <BottomNavItem to="/consumer/cart" icon={ShoppingCart} label={t('nav.cart')} />
        <BottomNavItem to="/profile" icon={User} label={t('nav.profile')} />
      </div>
    </nav>
  );
}

function BottomNavItem({ to, icon: Icon, label }: any) {
  return (
    <NavLink to={to} className={({ isActive }) =>
      `flex flex-col items-center p-2 ${isActive ? 'text-primary' : 'text-gray-500'}`
    }>
      <Icon className="h-5 w-5" />
      <span className="text-xs">{label}</span>
    </NavLink>
  );
}
```

**Tests:**
- AppLayout: renders header + outlet
- Header: shows user avatar when authenticated
- Header: shows login buttons when not authenticated
- BottomNav: shows on mobile breakpoint

## Definition of Done

- [ ] Router mit 30+ Routes konfiguriert
- [ ] RequireAuth + RoleGuard funktionieren
- [ ] AppLayout + 3 Role-Layouts (Consumer, Producer, Admin)
- [ ] Header + BottomNav + Sidebar mit User-Menu
- [ ] Tests: ≥ 80% Coverage für Guards + Layouts
- [ ] All Quality-Gates PASSED
