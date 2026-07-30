import { describe, it, expect, beforeEach, vi } from 'vitest';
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

beforeEach(() => {
  // Default brand = forest
  document.documentElement.setAttribute('data-brand', 'forest');
});

describe('LandingPage (marketing) — standard brand', () => {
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

  it('uses standard brand-mode', () => {
    wrap(<LandingPage />);
    expect(screen.getByTestId('marketing-landing').getAttribute('data-brand-mode')).toBe(
      'standard',
    );
  });
});

describe('LandingPage (marketing) — Dorflife brand', () => {
  beforeEach(() => {
    document.documentElement.setAttribute('data-brand', 'dorflife');
  });

  it('renders Dorflife hero with headline and subheadline', () => {
    wrap(<LandingPage />);
    expect(screen.getByTestId('dorflife-landing-hero')).toBeInTheDocument();
    expect(screen.getByTestId('dorflife-headline')).toBeInTheDocument();
    expect(screen.getByTestId('dorflife-subheadline')).toBeInTheDocument();
  });

  it('renders all Dorflife sections', () => {
    wrap(<LandingPage />);
    expect(screen.getByTestId('dorflife-landing-hero')).toBeInTheDocument();
    expect(screen.getByTestId('dorflife-problem')).toBeInTheDocument();
    expect(screen.getByTestId('dorflife-layers')).toBeInTheDocument();
    expect(screen.getByTestId('dorflife-principles')).toBeInTheDocument();
    expect(screen.getByTestId('dorflife-agents')).toBeInTheDocument();
    expect(screen.getByTestId('dorflife-transition')).toBeInTheDocument();
  });

  it('uses dorflife brand-mode', () => {
    wrap(<LandingPage />);
    expect(screen.getByTestId('marketing-landing').getAttribute('data-brand-mode')).toBe(
      'dorflife',
    );
  });

  it('does NOT render the standard hero in Dorflife mode', () => {
    wrap(<LandingPage />);
    expect(screen.queryByTestId('landing-hero')).not.toBeInTheDocument();
    expect(screen.queryByTestId('landing-newsletter')).not.toBeInTheDocument();
  });
});
