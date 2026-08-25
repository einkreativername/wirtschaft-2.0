import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HeaderIcon } from '../HeaderIcon';

function renderWithRouter(ui: React.ReactNode, initialEntries: Array<string> = ['/']) {
  return render(<MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>);
}

describe('HeaderIcon (W12-14)', () => {
  it('renders link with aria-label and icon', () => {
    renderWithRouter(
      <HeaderIcon to="/cart" icon={<span data-testid="icon">C</span>} label="Warenkorb" testId="header-cart" />,
    );
    const link = screen.getByTestId('header-cart');
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('aria-label', 'Warenkorb');
    expect(link).toHaveAttribute('href', '/cart');
    expect(screen.getByTestId('icon')).toBeInTheDocument();
  });

  it('does not render badge when count is 0', () => {
    renderWithRouter(
      <HeaderIcon to="/cart" icon={<span>C</span>} count={0} label="Warenkorb" testId="header-cart" />,
    );
    expect(screen.queryByTestId('header-cart-badge')).not.toBeInTheDocument();
    expect(screen.getByTestId('header-cart')).toHaveAttribute('aria-label', 'Warenkorb');
  });

  it('renders badge with number when count is 1-9', () => {
    renderWithRouter(
      <HeaderIcon to="/cart" icon={<span>C</span>} count={3} label="Warenkorb" testId="header-cart" />,
    );
    const badge = screen.getByTestId('header-cart-badge');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveTextContent('3');
    expect(screen.getByTestId('header-cart')).toHaveAttribute('aria-label', 'Warenkorb (3)');
  });

  it('caps badge at "9+" when count >= 10', () => {
    renderWithRouter(
      <HeaderIcon to="/cart" icon={<span>C</span>} count={42} label="Warenkorb" testId="header-cart" />,
    );
    const badge = screen.getByTestId('header-cart-badge');
    expect(badge).toHaveTextContent('9+');
    expect(screen.getByTestId('header-cart')).toHaveAttribute('aria-label', 'Warenkorb (42)');
  });

  it('treats undefined count as 0', () => {
    renderWithRouter(
      <HeaderIcon to="/cart" icon={<span>C</span>} label="Warenkorb" testId="header-cart" />,
    );
    expect(screen.queryByTestId('header-cart-badge')).not.toBeInTheDocument();
  });
});
