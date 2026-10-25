import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminDropdown } from '../AdminDropdown';

function renderWithRouter(ui: React.ReactNode) {
  return render(<MemoryRouter initialEntries={['/admin']}>{ui}</MemoryRouter>);
}

describe('AdminDropdown (W12-14)', () => {
  it('renders trigger with label "Admin" and icon', () => {
    renderWithRouter(<AdminDropdown />);
    const trigger = screen.getByTestId('nav-admin');
    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-label', 'Admin');
  });

  it('shows all 11 admin sub-routes when opened', () => {
    renderWithRouter(<AdminDropdown />);
    fireEvent.click(screen.getByTestId('nav-admin'));
    const menu = screen.getByTestId('nav-admin-menu');
    expect(menu).toBeInTheDocument();

    // Verify all 11 sub-routes are present
    const expectedLabels = [
      'Dashboard',
      'Nutzer',
      'Edge-Nodes',
      'Verifizierungen',
      'Produkt-Moderation',
      'Pickup-Locations',
      'Audit-Log',
      'Analytics',
      'Beta-Signups',
      'Media-Library',
      'Plattform-Settings',
    ];
    for (const label of expectedLabels) {
      expect(screen.getByRole('menuitem', { name: new RegExp(label) })).toBeInTheDocument();
    }
  });
});
