import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Skeleton } from '../skeleton';

describe('Skeleton (W13-2)', () => {
  it('renders div with animate-pulse class', () => {
    const { container } = render(<Skeleton data-testid="sk" />);
    const el = container.querySelector('[data-testid="sk"]');
    expect(el).toBeInTheDocument();
    expect(el?.className).toContain('animate-pulse');
  });

  it('applies custom className', () => {
    const { container } = render(<Skeleton className="h-12 w-32" data-testid="sk" />);
    const el = container.querySelector('[data-testid="sk"]');
    expect(el?.className).toContain('h-12');
    expect(el?.className).toContain('w-32');
  });

  it('passes through additional HTML attributes', () => {
    render(<Skeleton data-testid="sk" aria-label="Lade…" />);
    expect(screen.getByTestId('sk')).toHaveAttribute('aria-label', 'Lade…');
  });
});
