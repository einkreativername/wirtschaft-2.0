import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ErrorState } from '../ErrorState';

function renderWithRouter(ui: React.ReactNode) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('ErrorState (W13-1)', () => {
  it('renders title with role="alert"', () => {
    renderWithRouter(<ErrorState title="Test title" testId="err" />);
    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(screen.getByText('Test title')).toBeInTheDocument();
  });

  it('renders description when provided', () => {
    renderWithRouter(
      <ErrorState title="X" description="Y happened" testId="err" />,
    );
    expect(screen.getByText('Y happened')).toBeInTheDocument();
  });

  it('renders icon with default value', () => {
    renderWithRouter(<ErrorState title="X" testId="err" />);
    expect(screen.getByText('error_outline')).toBeInTheDocument();
  });

  it('renders custom icon when provided', () => {
    renderWithRouter(<ErrorState title="X" icon="wifi_off" testId="err" />);
    expect(screen.getByText('wifi_off')).toBeInTheDocument();
  });

  it('renders action as Button when onClick provided', () => {
    const onClick = vi.fn();
    renderWithRouter(
      <ErrorState title="X" action={{ label: 'Retry', onClick }} testId="err" />,
    );
    const btn = screen.getByRole('button', { name: 'Retry' });
    expect(btn).toBeInTheDocument();
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders action as Link when "to" provided', () => {
    renderWithRouter(
      <ErrorState title="X" action={{ label: 'Home', to: '/' }} testId="err" />,
    );
    const link = screen.getByRole('link', { name: 'Home' });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/');
  });

  it('renders both primary and secondary action', () => {
    renderWithRouter(
      <ErrorState
        title="X"
        action={{ label: 'Primary', onClick: vi.fn() }}
        secondaryAction={{ label: 'Secondary', to: '/' }}
        testId="err"
      />,
    );
    expect(screen.getByRole('button', { name: 'Primary' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Secondary' })).toBeInTheDocument();
  });

  it('renders children when provided', () => {
    renderWithRouter(
      <ErrorState title="X" testId="err">
        <div data-testid="child">Custom content</div>
      </ErrorState>,
    );
    expect(screen.getByTestId('child')).toBeInTheDocument();
  });

  it('uses inline variant with smaller styles', () => {
    const { container } = renderWithRouter(<ErrorState title="X" variant="inline" testId="err" />);
    // page variant uses min-h-[60vh], inline does not
    const alert = container.querySelector('[role="alert"]');
    expect(alert?.className).not.toContain('min-h-[60vh]');
  });
});
