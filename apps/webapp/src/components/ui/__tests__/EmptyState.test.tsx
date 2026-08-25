import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { EmptyState } from '../EmptyState';

function renderWithRouter(ui: React.ReactNode) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('EmptyState (W13-3)', () => {
  it('renders title with role="status"', () => {
    renderWithRouter(<EmptyState title="Leer" testId="es" />);
    const el = screen.getByTestId('es');
    expect(el).toBeInTheDocument();
    expect(el).toHaveAttribute('role', 'status');
    expect(screen.getByText('Leer')).toBeInTheDocument();
  });

  it('renders description when provided', () => {
    renderWithRouter(<EmptyState title="T" description="D" testId="es" />);
    expect(screen.getByText('D')).toBeInTheDocument();
  });

  it('renders icon with default value', () => {
    renderWithRouter(<EmptyState title="T" testId="es" />);
    expect(screen.getByText('inbox')).toBeInTheDocument();
  });

  it('renders custom icon', () => {
    renderWithRouter(<EmptyState title="T" icon="shopping_cart" testId="es" />);
    expect(screen.getByText('shopping_cart')).toBeInTheDocument();
  });

  it('renders action as Button when onClick provided', () => {
    const onClick = vi.fn();
    renderWithRouter(
      <EmptyState title="T" action={{ label: 'Aktion', onClick }} testId="es" />,
    );
    const btn = screen.getByRole('button', { name: 'Aktion' });
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders action as Link when "to" provided', () => {
    renderWithRouter(
      <EmptyState title="T" action={{ label: 'Home', to: '/' }} testId="es" />,
    );
    const link = screen.getByRole('link', { name: 'Home' });
    expect(link).toHaveAttribute('href', '/');
  });

  it('renders secondary action', () => {
    renderWithRouter(
      <EmptyState
        title="T"
        action={{ label: 'Primary', onClick: vi.fn() }}
        secondaryAction={{ label: 'Secondary', to: '/help' }}
        testId="es"
      />,
    );
    expect(screen.getByRole('link', { name: 'Secondary' })).toHaveAttribute('href', '/help');
  });

  it('uses page variant when specified', () => {
    const { container } = renderWithRouter(<EmptyState title="T" variant="page" testId="es" />);
    const el = container.querySelector('[role="status"]');
    expect(el?.className).toContain('min-h-[60vh]');
  });
});
