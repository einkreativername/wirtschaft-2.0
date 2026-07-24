import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LandingPage } from '../LandingPage.js';

// Avoid network in beta form during render
vi.stubGlobal('fetch', vi.fn());

function wrap(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('LandingPage (marketing)', () => {
  it('renders all major sections', () => {
    wrap(<LandingPage />);
    expect(screen.getByTestId('marketing-landing')).toBeInTheDocument();
    expect(screen.getByTestId('landing-hero')).toBeInTheDocument();
    expect(screen.getByTestId('landing-value-props')).toBeInTheDocument();
    expect(screen.getByTestId('landing-target-groups')).toBeInTheDocument();
    expect(screen.getByTestId('landing-how')).toBeInTheDocument();
    expect(screen.getByTestId('landing-impact')).toBeInTheDocument();
    expect(screen.getByTestId('landing-testimonials')).toBeInTheDocument();
    expect(screen.getByTestId('landing-newsletter')).toBeInTheDocument();
    expect(screen.getByTestId('beta-signup-form')).toBeInTheDocument();
  });
});
