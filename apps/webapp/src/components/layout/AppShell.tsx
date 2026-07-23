import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from '../theme/ThemeToggle.js';
import { BrandToggle } from '../theme/BrandToggle.js';
import { Button } from '../ui/button.js';
import { cn } from '../../lib/cn.js';

interface AppShellProps {
  children: ReactNode;
}

/**
 * AppShell — Sticky-Header (mit Blur-on-Scroll) + Container.
 * - Logo links, optional Nav, Theme/Brand-Toggles rechts
 * - Header bekommt backdrop-blur + bottom-border beim Scrollen
 */
export function AppShell({ children }: AppShellProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header
        className={cn(
          'sticky top-0 z-50 w-full border-b transition-colors duration-200',
          scrolled ? 'border-border bg-background/80 backdrop-blur-md' : 'border-transparent bg-background',
        )}
        data-testid="app-header"
      >
        <div className="container flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="material-symbols-outlined text-primary">eco</span>
            <span>WIRtschaft</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm">
            <Link
              to="/discover"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Entdecken
            </Link>
            <Link
              to="/me"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Profil
            </Link>
          </nav>

          <div className="flex items-center gap-1">
            <BrandToggle />
            <ThemeToggle />
            <Button asChild variant="default" size="sm" className="ml-2">
              <Link to="/signin">Anmelden</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>
    </div>
  );
}
