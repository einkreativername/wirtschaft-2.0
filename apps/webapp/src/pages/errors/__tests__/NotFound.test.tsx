import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NotFound } from '../NotFound';

function renderWithRouter(ui: React.ReactNode, initialEntries: Array<string> = ['/some/unknown/path']) {
  return render(<MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>);
}

describe('NotFound (W13-1)', () => {
  it('renders 404 heading', () => {
    renderWithRouter(<NotFound />);
    expect(screen.getByText('Seite nicht gefunden')).toBeInTheDocument();
  });

  it('renders link to home', () => {
    renderWithRouter(<NotFound />);
    const home = screen.getByRole('link', { name: 'Zur Startseite' });
    expect(home).toHaveAttribute('href', '/');
  });

  it('renders secondary link to discover', () => {
    renderWithRouter(<NotFound />);
    const discover = screen.getByRole('link', { name: /entdecken/i });
    expect(discover).toHaveAttribute('href', '/discover');
  });
});
