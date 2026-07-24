import { Link } from 'react-router-dom';

const LINKS = [
  { to: '/imprint', label: 'Impressum' },
  { to: '/terms', label: 'AGB' },
  { to: '/privacy', label: 'Datenschutz' },
  { to: '/cookies', label: 'Cookies' },
] as const;

export function SiteFooter() {
  return (
    <footer
      className="border-t mt-auto py-8 bg-muted/30"
      role="contentinfo"
      data-testid="site-footer"
    >
      <div className="container flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
        <p>© {new Date().getFullYear()} WIRtschaft</p>
        <nav className="flex flex-wrap gap-4" aria-label="Rechtliches">
          {LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
