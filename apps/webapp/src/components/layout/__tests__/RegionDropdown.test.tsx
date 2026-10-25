import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { RegionDropdown } from '../RegionDropdown';

function renderWithRouter(ui: React.ReactNode) {
  return render(<MemoryRouter initialEntries={['/municipal']}>{ui}</MemoryRouter>);
}

describe('RegionDropdown (W12-14)', () => {
  it('renders trigger with label "Region"', () => {
    renderWithRouter(<RegionDropdown />);
    const trigger = screen.getByTestId('nav-municipal');
    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-label', 'Region');
  });

  it('shows 2 municipal sub-routes when opened', () => {
    renderWithRouter(<RegionDropdown />);
    fireEvent.click(screen.getByTestId('nav-municipal'));
    const menu = screen.getByTestId('nav-municipal-menu');
    expect(menu).toBeInTheDocument();

    expect(screen.getByRole('menuitem', { name: /Dashboard/ })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Edge-Nodes/ })).toBeInTheDocument();
  });
});
