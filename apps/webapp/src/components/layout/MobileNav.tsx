/**
 * MobileNav (W12-14) — Burger-Dropdown für <md-Viewport.
 *
 * Zeigt alle wesentlichen Links, gruppiert nach Sektion (Hauptnav, Producer,
 * Admin, Region). Schließt bei Outside-Click, Escape oder Route-Change.
 *
 * Kein <Sheet>/<Dialog>-Primitive — eigene <dialog>-lose Implementierung mit
 * fixed Backdrop. Hält den Bundle klein.
 */
import { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth, hasRole } from '@/lib/auth-context';
import { useMyGroups } from '@/lib/groups';
import { useCart } from '@/lib/cart';
import { useThreads } from '@/lib/messages';
import { useFavorites } from '@/lib/favorites';
import { useOpenOrdersCount } from '@/lib/orders';
import { cn } from '@/lib/cn';

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const isAdmin = hasRole(user, 'ADMIN');
  const isMunicipal = hasRole(user, 'MUNICIPAL') || isAdmin;
  const isProducer = hasRole(user, 'PRODUCER') || isAdmin;
  const { data: groupsData } = useMyGroups();
  const myGroups = groupsData?.groups ?? [];

  const { data: cart } = useCart();
  const cartCount = cart?.items.length ?? 0;
  const { data: threads } = useThreads();
  const messagesUnread = (threads?.threads ?? []).reduce((s, t) => s + t.unreadCount, 0);
  const { data: favs } = useFavorites();
  const favCount = (favs?.totalGroups ?? 0) + (favs?.totalProducts ?? 0);
  const openOrders = useOpenOrdersCount();

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const menu = menuRef.current;
    const items = menu?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
    items?.[0]?.focus();

    function onClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
        return;
      }
      if (e.key !== 'Tab' || !items?.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="md:hidden">
      <button
        ref={toggleRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Menü schließen' : 'Menü öffnen'}
        aria-expanded={open}
        aria-controls="mobile-nav-menu"
        data-testid="mobile-nav-toggle"
        className="p-2 rounded-md hover:bg-muted text-muted-foreground"
      >
        <span className="material-symbols-outlined">{open ? 'close' : 'menu'}</span>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
            data-testid="mobile-nav-backdrop"
          />
          <div
            ref={menuRef}
            id="mobile-nav-menu"
            role="menu"
            data-testid="mobile-nav-menu"
            className="fixed right-0 top-16 bottom-0 z-50 w-72 max-w-[80vw] bg-popover border-l shadow-xl overflow-y-auto"
          >
            <Section title="Hauptnavigation">
              <Item to="/discover" icon="explore" label="Entdecken" />
              <Item to="/search" icon="search" label="Suche" />
              {isAuthenticated && <Item to="/me" icon="person" label="Profil" />}
            </Section>

            {isAuthenticated && (
              <Section title="Ich">
                <Item to="/cart" icon="shopping_cart" label="Warenkorb" count={cartCount} />
                <Item to="/favorites" icon="favorite" label="Favoriten" count={favCount} />
                <Item to="/messages" icon="mail" label="Nachrichten" count={messagesUnread} />
                <Item to="/orders" icon="receipt_long" label="Meine Bestellungen" count={openOrders} />
              </Section>
            )}

            {isProducer && myGroups.length > 0 && (
              <Section title="Meine Gruppen">
                {myGroups.map((g) => (
                  <Item
                    key={g.id}
                    to={`/groups/${g.id}/dashboard`}
                    icon="storefront"
                    label={g.name}
                    sublabel={g.isVerified ? 'Verifiziert' : 'Unverifiziert'}
                  />
                ))}
              </Section>
            )}

            {isAdmin && (
              <Section title="Admin">
                <Item to="/admin" icon="dashboard" label="Dashboard" />
                <Item to="/admin/users" icon="group" label="Nutzer" />
                <Item to="/admin/edge-nodes" icon="cell_tower" label="Edge-Nodes" />
                <Item to="/admin/verifications" icon="verified" label="Verifizierungen" />
                <Item to="/admin/products" icon="inventory_2" label="Produkt-Moderation" />
                <Item to="/admin/pickup-locations" icon="location_on" label="Pickup-Locations" />
                <Item to="/admin/audit-log" icon="history" label="Audit-Log" />
                <Item to="/admin/analytics" icon="monitoring" label="Analytics" />
                <Item to="/admin/beta-signups" icon="mail" label="Beta-Signups" />
                <Item to="/admin/media" icon="photo_library" label="Media-Library" />
                <Item to="/admin/settings" icon="settings" label="Plattform-Settings" />
              </Section>
            )}

            {isMunicipal && (
              <Section title="Region">
                <Item to="/municipal" icon="dashboard" label="Dashboard" />
                <Item to="/municipal/edge-nodes" icon="cell_tower" label="Edge-Nodes" />
              </Section>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b last:border-b-0">
      <h3 className="px-4 pt-3 pb-1 text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">
        {title}
      </h3>
      <ul className="pb-2">{children}</ul>
    </div>
  );
}

function Item({
  to,
  icon,
  label,
  count,
  sublabel,
}: {
  to: string;
  icon: string;
  label: string;
  count?: number;
  sublabel?: string;
}) {
  return (
    <li role="none">
      <Link
        to={to}
        role="menuitem"
        data-testid={`mobile-nav-item-${to.replace(/[^a-z0-9]/gi, '-')}`}
        className={cn(
          'flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors',
        )}
      >
        <span className="material-symbols-outlined text-base text-muted-foreground">{icon}</span>
        <span className="flex-1 truncate">{label}</span>
        {sublabel && <span className="text-[10px] text-muted-foreground">{sublabel}</span>}
        {typeof count === 'number' && count > 0 && (
          <span
            data-testid={`mobile-nav-count-${to.replace(/[^a-z0-9]/gi, '-')}`}
            className="bg-red-500 text-white text-[10px] rounded-full h-4 min-w-4 px-1 flex items-center justify-center font-bold"
          >
            {count > 9 ? '9+' : count}
          </span>
        )}
      </Link>
    </li>
  );
}
