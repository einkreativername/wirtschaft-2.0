import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ErrorBoundary } from '../ErrorBoundary.js';

const Problematic = () => {
  throw new Error('Test error');
};

function renderWithRouter(ui: React.ReactNode) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('ErrorBoundary (W13-1)', () => {
  it('renders children when no error', () => {
    renderWithRouter(
      <ErrorBoundary>
        <div>OK</div>
      </ErrorBoundary>,
    );
    expect(screen.getByText('OK')).toBeInTheDocument();
  });

  it('renders error UI when child throws', () => {
    // Suppress console.error for expected error
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    renderWithRouter(
      <ErrorBoundary>
        <Problematic />
      </ErrorBoundary>,
    );
    expect(screen.getByText('Etwas ist schiefgelaufen')).toBeInTheDocument();
    expect(screen.getByTestId('error-boundary-detail')).toHaveTextContent('Test error');
    expect(screen.getByRole('button', { name: 'Erneut versuchen' })).toBeInTheDocument();

    spy.mockRestore();
  });

  it('resets state when "Erneut versuchen" is clicked', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // Use a state-toggle child
    let shouldThrow = true;
    const Conditional = () => {
      if (shouldThrow) throw new Error('Boom');
      return <div>Recovered</div>;
    };

    renderWithRouter(
      <ErrorBoundary>
        <Conditional />
      </ErrorBoundary>,
    );
    expect(screen.getByText('Etwas ist schiefgelaufen')).toBeInTheDocument();

    // Flip state, then click reset
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }));

    expect(screen.getByText('Recovered')).toBeInTheDocument();
    spy.mockRestore();
  });

  it('uses custom fallback when provided', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    renderWithRouter(
      <ErrorBoundary fallback={(err) => <div>Custom: {err.message}</div>}>
        <Problematic />
      </ErrorBoundary>,
    );
    expect(screen.getByText('Custom: Test error')).toBeInTheDocument();
    spy.mockRestore();
  });
});
