import { useState } from 'react';
import { useAuth } from '../../lib/auth-context.js';

/**
 * RoleSwitcher — Welle 12 #W12-10: Multi-Role-Switcher.
 *
 * Sichtbar nur wenn user.roles.length > 1 (User hat mehr als eine Rolle).
 * Wechsel zwischen Rollen ändert die sichtbare Nav und Route-Guards.
 *
 * Persistenz: localStorage (über AuthContext.setActiveRole).
 */
const ROLE_LABELS: Record<string, { de: string; icon: string }> = {
  CONSUMER: { de: 'Verbraucher', icon: 'shopping_cart' },
  PRODUCER: { de: 'Erzeuger', icon: 'storefront' },
  MUNICIPAL: { de: 'Kommune', icon: 'account_balance' },
  ADMIN: { de: 'Admin', icon: 'admin_panel_settings' },
};

export function RoleSwitcher() {
  const { user, activeRole, setActiveRole } = useAuth();
  const [open, setOpen] = useState(false);

  if (!user || user.roles.length < 2) return null;

  const current = activeRole ?? user.role;
  const currentLabel = ROLE_LABELS[current] ?? { de: current, icon: 'person' };

  return (
    <div className="relative" data-testid="role-switcher">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 px-2 py-1 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        aria-label={`Aktive Rolle: ${currentLabel.de}. Klicken zum Wechseln.`}
        aria-expanded={open}
        aria-haspopup="listbox"
        data-testid="role-switcher-trigger"
      >
        <span className="material-symbols-outlined text-base" aria-hidden="true">
          {currentLabel.icon}
        </span>
        <span className="hidden sm:inline">{currentLabel.de}</span>
        <span className="material-symbols-outlined text-base" aria-hidden="true">
          {open ? 'expand_less' : 'expand_more'}
        </span>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <ul
            role="listbox"
            aria-label="Rolle auswählen"
            className="absolute right-0 top-full mt-1 z-20 min-w-[180px] rounded-md border border-border bg-background shadow-lg py-1"
            data-testid="role-switcher-menu"
          >
            {user.roles.map((role) => {
              const label = ROLE_LABELS[role] ?? { de: role, icon: 'person' };
              const isActive = role === current;
              return (
                <li key={role} role="option" aria-selected={isActive}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveRole(role === user.role ? null : role);
                      setOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted transition-colors text-left"
                    data-testid={`role-option-${role}`}
                  >
                    <span
                      className="material-symbols-outlined text-base"
                      aria-hidden="true"
                    >
                      {label.icon}
                    </span>
                    <span className="flex-1">{label.de}</span>
                    {isActive && (
                      <span
                        className="material-symbols-outlined text-base text-primary"
                        aria-hidden="true"
                      >
                        check
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
