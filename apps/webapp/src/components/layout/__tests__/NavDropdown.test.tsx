import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NavDropdown } from '../NavDropdown';

const ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: 'dashboard' },
  { to: '/admin/users', label: 'Nutzer', icon: 'group' },
  { to: '/admin/audit-log', label: 'Audit-Log', icon: 'history' },
];

function renderWithRouter(ui: React.ReactNode, initialEntries: Array<string> = ['/admin']) {
  return render(<MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>);
}

describe('NavDropdown (W12-14)', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it('renders trigger button with aria-haspopup and aria-expanded=false', () => {
    renderWithRouter(
      <NavDropdown label="Admin" icon={<span>A</span>} items={ITEMS} testId="nav-admin" />,
    );
    const trigger = screen.getByTestId('nav-admin');
    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens menu on click and shows all items', () => {
    renderWithRouter(
      <NavDropdown label="Admin" icon={<span>A</span>} items={ITEMS} testId="nav-admin" />,
    );
    fireEvent.click(screen.getByTestId('nav-admin'));
    const menu = screen.getByTestId('nav-admin-menu');
    expect(menu).toBeInTheDocument();
    expect(menu).toHaveAttribute('role', 'menu');
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Nutzer')).toBeInTheDocument();
    expect(screen.getByText('Audit-Log')).toBeInTheDocument();
    expect(screen.getByTestId('nav-admin')).toHaveAttribute('aria-expanded', 'true');
  });

  it('closes menu on second click of trigger', () => {
    renderWithRouter(
      <NavDropdown label="Admin" icon={<span>A</span>} items={ITEMS} testId="nav-admin" />,
    );
    const trigger = screen.getByTestId('nav-admin');
    fireEvent.click(trigger);
    expect(screen.getByTestId('nav-admin-menu')).toBeInTheDocument();
    fireEvent.click(trigger);
    expect(screen.queryByTestId('nav-admin-menu')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes menu on Escape key', () => {
    renderWithRouter(
      <NavDropdown label="Admin" icon={<span>A</span>} items={ITEMS} testId="nav-admin" />,
    );
    fireEvent.click(screen.getByTestId('nav-admin'));
    expect(screen.getByTestId('nav-admin-menu')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('nav-admin-menu')).not.toBeInTheDocument();
  });

  it('marks active item with bg-muted when current route matches', () => {
    renderWithRouter(
      <NavDropdown label="Admin" icon={<span>A</span>} items={ITEMS} testId="nav-admin" />,
      ['/admin/users'],
    );
    fireEvent.click(screen.getByTestId('nav-admin'));
    // Find the menuitem link for /admin/users
    const activeItem = screen.getByRole('menuitem', { name: /Nutzer/ });
    expect(activeItem.className).toContain('bg-muted');
    expect(activeItem.className).toContain('font-medium');
  });

  it('renders items as menuitems with correct role', () => {
    renderWithRouter(
      <NavDropdown label="Admin" icon={<span>A</span>} items={ITEMS} testId="nav-admin" />,
    );
    fireEvent.click(screen.getByTestId('nav-admin'));
    const menuitems = screen.getAllByRole('menuitem');
    expect(menuitems).toHaveLength(3);
  });
});
