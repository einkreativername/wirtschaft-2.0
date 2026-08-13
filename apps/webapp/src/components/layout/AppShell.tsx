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
import { cn } from '../../lib/cn.js';

interface AppShellProps {
  children: ReactNode;
}

/**
 * AppShell — Sticky-Header (mit Blur-on-Scroll) + Container.
 * - SkipToContent-Link für Keyboard-User (A11y WCAG 2.4.1)
 * - Brand-aware Logo: Dorflife-Logo für data-brand=dorflife,
 *   Standard-WIRtschaft-Logo sonst.
 * - Header bekommt backdrop-blur + bottom-border beim Scrollen
 */
export function AppShell({ children }: AppShellProps) {
  const [scrolled, setScrolled] = useState(false);
  const [brand, setBrand] = useState<Brand>('forest');
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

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

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SkipToContent />
      <header
        className={cn(
          'sticky top-0 z-50 w-full border-b transition-colors duration-200',
          scrolled ? 'border-border bg-background/80 backdrop-blur-md' : 'border-transparent bg-background',
        )}
        data-testid="app-header"
        role="banner"
      >
        <div className="container flex h-16 items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-2 font-semibold tracking-tight"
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

          <nav className="hidden md:flex items-center gap-6 text-sm" aria-label="Hauptnavigation">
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
            <Link
              to="/me"
              className="text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              Profil
            </Link>
            {hasRole(user, 'ADMIN') && (
              <Link
                to="/admin"
                className="text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                data-testid="nav-admin"
              >
                Admin
              </Link>
            )}
            {(hasRole(user, 'MUNICIPAL') || hasRole(user, 'ADMIN')) && (
              <Link
                to="/municipal"
                className="text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                data-testid="nav-municipal"
              >
                Region
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-1">
            {isAuthenticated && (
              <>
                <RoleSwitcher />
                <NotificationBell />
              </>
            )}
            <PushOptIn />
            <BrandToggle />
            <ThemeToggle />
            {isAuthenticated ? (
              <>
                <span className="hidden sm:inline text-sm text-muted-foreground ml-2">
                  {user?.firstName ?? user?.email}
                </span>
                <Button variant="outline" size="sm" className="ml-2" onClick={handleLogout}>
                  Abmelden
                </Button>
              </>
            ) : (
              <Button asChild variant="default" size="sm" className="ml-2">
                <Link to="/signin">Anmelden</Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
