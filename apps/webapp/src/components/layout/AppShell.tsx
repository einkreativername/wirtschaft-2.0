import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ThemeToggle } from '../theme/ThemeToggle.js';
import { BrandToggle, type Brand } from '../theme/BrandToggle.js';
import { Button } from '../ui/button.js';
import { SkipToContent } from '../SkipToContent.js';
import { DorflifeLogo } from '../branding/DorflifeLogo.js';
import { PushOptIn } from '../notifications/PushOptIn.js';
import { NotificationBell } from '../notifications/NotificationBell.js';
import { SiteFooter } from './SiteFooter.js';
import { RoleSwitcher } from './RoleSwitcher.js';
import { useAuth, hasRole } from '../../lib/auth-context.js';
import { useOnlineStatus } from '../../lib/useOnlineStatus.js';
import { cn } from '../../lib/cn.js';
import { CartIcon, FavoritesIcon, MessagesIcon, OrdersIcon } from './HeaderIcons.js';
import { AdminDropdown } from './AdminDropdown.js';
import { RegionDropdown } from './RegionDropdown.js';
import { GroupDropdown } from './GroupDropdown.js';
import { MobileNav } from './MobileNav.js';
import { RetryBanner } from '../ui/RetryBanner.js';
import { DemoModeBanner } from './DemoModeBanner.js';
import { Offline } from '../../pages/errors/Offline.js';

interface AppShellProps {
  children: ReactNode;
}

/**
 * AppShell — Sticky-Header (mit Blur-on-Scroll) + Container.
 * W12-14: Header-Makeover
 * - Cart/Favorites/Messages/Orders Icons mit Counter
 * - Admin/Region als Dropdowns mit Sub-Routen
 * - Producer-Group-Dropdown (für User mit Group-Membership)
 * - Mobile Burger-Menü (MobileNav)
 */
export function AppShell({ children }: AppShellProps) {
  const [scrolled, setScrolled] = useState(false);
  const [brand, setBrand] = useState<Brand>('forest');
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const online = useOnlineStatus();

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Beobachte data-brand Attribut, um Logo zu wechseln
  useEffect(() => {
    function readBrand() {
      const attr = document.documentElement.getAttribute('data-brand') as Brand | null;
      setBrand(attr && ['forest', 'emerald', 'dorflife'].includes(attr) ? attr : 'forest');
    }
    readBrand();
    const obs = new MutationObserver(readBrand);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-brand'] });
    return () => obs.disconnect();
  }, []);

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  const isDorflife = brand === 'dorflife';
  const isAdmin = hasRole(user, 'ADMIN');
  const isMunicipal = hasRole(user, 'MUNICIPAL');

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SkipToContent />
      {/* W13-1: Offline-Erkennung — Offline-Page statt normaler UI rendern */}
      {!online ? (
        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          <Offline />
        </main>
      ) : (
        <>
          <DemoModeBanner />
          <RetryBanner />
      <header
        className={cn(
          'sticky top-0 z-50 w-full border-b transition-colors duration-200',
          scrolled ? 'border-border bg-background/80 backdrop-blur-md' : 'border-transparent bg-background',
        )}
        data-testid="app-header"
        role="banner"
      >
        <div className="container flex h-16 items-center justify-between gap-2">
          <Link
            to="/"
            className="flex items-center gap-2 font-semibold tracking-tight flex-shrink-0"
            aria-label={isDorflife ? 'Digital Dorflife — Startseite' : 'WIRtschaft — Startseite'}
            data-testid="app-logo"
          >
            {isDorflife ? (
              <DorflifeLogo size={32} />
            ) : (
              <>
                <span className="material-symbols-outlined text-primary" aria-hidden="true">eco</span>
                <span>WIRtschaft</span>
              </>
            )}
          </Link>

          {/* Desktop-Nav (md+) */}
          <nav className="hidden md:flex items-center gap-4 text-sm" aria-label="Hauptnavigation">
            <Link
              to="/discover"
              className="text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              Entdecken
            </Link>
            <Link
              to="/search"
              className="text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              Suche
            </Link>
            <GroupDropdown />
            {isAdmin && <AdminDropdown />}
            {(isMunicipal || isAdmin) && <RegionDropdown />}
            <Link
              to="/me"
              className="text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              Profil
            </Link>
          </nav>

          <div className="flex items-center gap-1">
            {isAuthenticated && (
              <>
                <RoleSwitcher />
                <div className="hidden sm:flex items-center">
                  <CartIcon />
                  <FavoritesIcon />
                  <MessagesIcon />
                  <OrdersIcon />
                </div>
                <NotificationBell />
              </>
            )}
            <PushOptIn />
            <BrandToggle />
            <ThemeToggle />
            {isAuthenticated ? (
              <span className="hidden lg:inline text-sm text-muted-foreground ml-2" data-testid="user-label">
                {user?.firstName ?? user?.email}
              </span>
            ) : (
              <Button asChild variant="default" size="sm" className="ml-2 hidden md:inline-flex">
                <Link to="/signin">Anmelden</Link>
              </Button>
            )}
            {isAuthenticated && (
              <Button
                variant="outline"
                size="sm"
                className="ml-2 hidden md:inline-flex"
                onClick={handleLogout}
                data-testid="logout-btn"
              >
                Abmelden
              </Button>
            )}
            <MobileNav />
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <SiteFooter />
        </>
      )}
    </div>
  );
}
