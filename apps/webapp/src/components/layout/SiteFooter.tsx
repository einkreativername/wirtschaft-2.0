import { Link } from 'react-router-dom';

const COLUMNS = [
  {
    title: 'Produkt',
    links: [
      { to: '/discover', label: 'Entdecken' },
      { to: '/search', label: 'Suche' },
      { to: '/signup', label: 'Registrieren' },
      { to: '/#beta-signup', label: 'Beta' },
    ],
  },
  {
    title: 'Unternehmen',
    links: [
      { to: '/about', label: 'Über uns' },
      { to: '/careers', label: 'Karriere' },
      { to: '/press', label: 'Presse' },
      { to: '/blog', label: 'Blog' },
    ],
  },
  {
    title: 'Community',
    links: [
      { to: '/community', label: 'Community' },
      { to: '/status', label: 'Status' },
      { to: '/help/offline', label: 'Offline-Hilfe' },
    ],
  },
  {
    title: 'Rechtliches',
    links: [
      { to: '/imprint', label: 'Impressum' },
      { to: '/terms', label: 'AGB' },
      { to: '/privacy', label: 'Datenschutz' },
      { to: '/cookies', label: 'Cookies' },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer
      className="border-t mt-auto py-12 bg-muted/30"
      role="contentinfo"
      data-testid="site-footer"
    >
      <div className="container grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-1 space-y-2">
          <p className="font-semibold flex items-center gap-1">
            <span className="material-symbols-outlined text-primary text-base">eco</span>
            WIRtschaft
          </p>
          <p className="text-sm text-muted-foreground">
            Regionale Produkte. Direkt vom Erzeuger.
          </p>
          <p className="text-xs text-muted-foreground pt-4">
            © {new Date().getFullYear()} WIRtschaft
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <p className="font-semibold text-sm mb-3">{col.title}</p>
            <nav className="flex flex-col gap-2 text-sm text-muted-foreground" aria-label={col.title}>
              {col.links.map((l) => (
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
        ))}
      </div>
    </footer>
  );
}
