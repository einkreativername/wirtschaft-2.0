/**
 * AdminDropdown (W12-14)
 * Sichtbar nur für ADMIN-Role. Liste aller Admin-Sub-Routen.
 */
import { NavDropdown } from './NavDropdown';

export function AdminDropdown() {
  return (
    <NavDropdown
      label="Admin"
      icon={<span className="material-symbols-outlined text-base">shield_person</span>}
      testId="nav-admin"
      items={[
        { to: '/admin', label: 'Dashboard', icon: 'dashboard' },
        { to: '/admin/users', label: 'Nutzer', icon: 'group' },
        { to: '/admin/edge-nodes', label: 'Edge-Nodes', icon: 'cell_tower' },
        { to: '/admin/verifications', label: 'Verifizierungen', icon: 'verified' },
        { to: '/admin/products', label: 'Produkt-Moderation', icon: 'inventory_2' },
        { to: '/admin/pickup-locations', label: 'Pickup-Locations', icon: 'location_on' },
        { to: '/admin/audit-log', label: 'Audit-Log', icon: 'history' },
        { to: '/admin/analytics', label: 'Analytics', icon: 'monitoring' },
        { to: '/admin/beta-signups', label: 'Beta-Signups', icon: 'mail' },
        { to: '/admin/media', label: 'Media-Library', icon: 'photo_library' },
        { to: '/admin/settings', label: 'Plattform-Settings', icon: 'settings' },
      ]}
    />
  );
}
