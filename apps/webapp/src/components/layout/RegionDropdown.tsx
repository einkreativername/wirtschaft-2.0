/**
 * RegionDropdown (W12-14)
 * Sichtbar für MUNICIPAL oder ADMIN. Region/Municipal-Sub-Routen.
 */
import { NavDropdown } from './NavDropdown';

export function RegionDropdown() {
  return (
    <NavDropdown
      label="Region"
      icon={<span className="material-symbols-outlined text-base">location_city</span>}
      testId="nav-municipal"
      items={[
        { to: '/municipal', label: 'Dashboard', icon: 'dashboard' },
        { to: '/municipal/edge-nodes', label: 'Edge-Nodes', icon: 'cell_tower' },
      ]}
    />
  );
}
