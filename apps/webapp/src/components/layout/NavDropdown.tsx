/**
 * NavDropdown (W12-14) — generischer Dropdown-Wrapper.
 *
 * Pattern: Click-Toggle, Outside-Click-Close, ARIA-expanded/haspopup, Keyboard
 * (Escape close, ↓ bei Open). Identisch zu NotificationBell.
 */
import { useState, useRef, useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/cn';

export interface NavDropdownItem {
  to: string;
  label: string;
  icon?: ReactNode;
  /** Optional Badge, z.B. "Neu" oder Counter-String */
  badge?: string;
}

interface NavDropdownProps {
  /** Top-Level Link, der das Dropdown öffnet (oder direkter Navigate, wenn ein Item. */
  label: string;
  icon: ReactNode;
  items: NavDropdownItem[];
  /** Test-Hook */
  testId: string;
}

export function NavDropdown({ label, icon, items, testId }: NavDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  // Close on outside click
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

  // Close on route change
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        data-testid={testId}
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm px-1 py-1"
      >
        {icon}
        <span className="hidden lg:inline">{label}</span>
        <span
          aria-hidden="true"
          className={cn('transition-transform', open && 'rotate-180')}
        >
          ▾
        </span>
      </button>

      {open && (
        <div
          role="menu"
          data-testid={`${testId}-menu`}
          className="absolute right-0 top-full mt-2 w-64 bg-popover border border-border rounded-lg shadow-lg z-50 overflow-hidden"
        >
          <ul>
            {items.map((it) => {
              const active = location.pathname === it.to;
              return (
                <li key={it.to} role="none">
                  <Link
                    to={it.to}
                    role="menuitem"
                    data-testid={`${testId}-item-${it.to.replace(/[^a-z0-9]/gi, '-')}`}
                    className={cn(
                      'flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted transition-colors',
                      active && 'bg-muted text-foreground font-medium',
                    )}
                  >
                    {it.icon && (
                      <span className="material-symbols-outlined text-base text-muted-foreground">
                        {it.icon}
                      </span>
                    )}
                    <span className="flex-1 truncate">{it.label}</span>
                    {it.badge && (
                      <span className="text-[10px] uppercase tracking-wide bg-primary/10 text-primary rounded px-1.5 py-0.5">
                        {it.badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
