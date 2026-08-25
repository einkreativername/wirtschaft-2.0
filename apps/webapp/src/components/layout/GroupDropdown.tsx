/**
 * GroupDropdown (W12-14)
 *
 * Producer-Group-Verwaltung. Sichtbar wenn:
 * - hasRole(user, 'PRODUCER') ODER hasRole(user, 'ADMIN')
 * - User in mindestens einer Group ist (useMyGroups)
 *
 * Wenn nur 1 Group: Direkt-Links auf Sub-Routen dieser Group.
 * Wenn mehrere Groups: Top-Level "Dashboard" + Sub-Items mit Group-Selector.
 */
import { Link, useLocation } from 'react-router-dom';
import { useState, useRef, useEffect } from 'react';
import { useAuth, hasRole } from '@/lib/auth-context';
import { useMyGroups } from '@/lib/groups';
import { cn } from '@/lib/cn';

const SUB_ROUTES = [
  { key: 'dashboard', label: 'Dashboard', icon: 'dashboard', path: '/dashboard' },
  { key: 'products', label: 'Produkte', icon: 'inventory_2', path: '/products' },
  { key: 'members', label: 'Mitglieder', icon: 'group', path: '/members' },
  { key: 'pickup', label: 'Pickup-Locations', icon: 'location_on', path: '/pickup-locations' },
  { key: 'orders', label: 'Bestellungen', icon: 'receipt_long', path: '/orders' },
  { key: 'settings', label: 'Einstellungen', icon: 'settings', path: '/settings' },
] as const;

export function GroupDropdown() {
  const { user } = useAuth();
  const isProducer = hasRole(user, 'PRODUCER') || hasRole(user, 'ADMIN');
  const { data, isLoading } = useMyGroups();
  const groups = data?.groups ?? [];

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => setOpen(false), [location.pathname]);

  if (!isProducer) return null;
  if (isLoading) {
    return (
      <div className="text-sm text-muted-foreground px-1" data-testid="nav-group-loading">
        …
      </div>
    );
  }
  if (groups.length === 0) {
    // Producer ohne Group — kein Dropdown, aber Discover/Suche reicht
    return null;
  }

  const single = groups.length === 1 ? groups[0] : null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Meine Gruppen"
        data-testid="nav-group"
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm px-1 py-1"
      >
        <span className="material-symbols-outlined text-base">storefront</span>
        <span className="hidden lg:inline">
          {single ? single.name : `Meine Gruppen (${groups.length})`}
        </span>
        <span aria-hidden="true" className={cn('transition-transform', open && 'rotate-180')}>
          ▾
        </span>
      </button>

      {open && (
        <div
          role="menu"
          data-testid="nav-group-menu"
          className="absolute right-0 top-full mt-2 w-72 bg-popover border border-border rounded-lg shadow-lg z-50 overflow-hidden"
        >
          {single ? (
            <SingleGroupMenu groupId={single.id} groupName={single.name} />
          ) : (
            <MultiGroupMenu groups={groups} />
          )}
        </div>
      )}
    </div>
  );
}

function SingleGroupMenu({ groupId, groupName }: { groupId: number; groupName: string }) {
  return (
    <>
      <div className="px-3 py-2 border-b bg-muted/30">
        <div className="text-xs text-muted-foreground">Aktive Gruppe</div>
        <div className="text-sm font-medium truncate">{groupName}</div>
      </div>
      <ul>
        <li role="none">
          <Link
            to={`/groups/${groupId}`}
            role="menuitem"
            className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted transition-colors"
          >
            <span className="material-symbols-outlined text-base">visibility</span>
            <span>Public-Profil</span>
          </Link>
        </li>
        {SUB_ROUTES.map((r) => (
          <li key={r.key} role="none">
            <Link
              to={`/groups/${groupId}${r.path}`}
              role="menuitem"
              className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted transition-colors"
            >
              <span className="material-symbols-outlined text-base">{r.icon}</span>
              <span>{r.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function MultiGroupMenu({ groups }: { groups: { id: number; name: string; isVerified: boolean }[] }) {
  const [selected, setSelected] = useState(groups[0]);
  return (
    <>
      <div className="px-3 py-2 border-b bg-muted/30">
        <label htmlFor="group-selector" className="text-xs text-muted-foreground block mb-1">
          Gruppe wählen
        </label>
        <select
          id="group-selector"
          data-testid="nav-group-selector"
          value={selected.id}
          onChange={(e) => {
            const next = groups.find((g) => g.id === Number(e.target.value));
            if (next) setSelected(next);
          }}
          className="w-full text-sm bg-background border rounded px-2 py-1"
        >
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name} {g.isVerified && '✓'}
            </option>
          ))}
        </select>
      </div>
      <ul>
        <li role="none">
          <Link
            to={`/groups/${selected.id}`}
            role="menuitem"
            className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted transition-colors"
          >
            <span className="material-symbols-outlined text-base">visibility</span>
            <span>Public-Profil</span>
          </Link>
        </li>
        {SUB_ROUTES.map((r) => (
          <li key={r.key} role="none">
            <Link
              to={`/groups/${selected.id}${r.path}`}
              role="menuitem"
              className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted transition-colors"
            >
              <span className="material-symbols-outlined text-base">{r.icon}</span>
              <span>{r.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
