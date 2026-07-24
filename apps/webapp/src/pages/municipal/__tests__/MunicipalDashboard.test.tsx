import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { MunicipalDashboard } from '../MunicipalDashboard.js';

vi.mock('../../../lib/municipal.js', () => ({
  useMunicipalDashboard: () => ({
    isLoading: false,
    isError: false,
    data: {
      region: 'Musterregion',
      generatedAt: new Date().toISOString(),
      mock: true,
      kpis: {
        producers: 50,
        consumers: 700,
        orders30d: 120,
        revenue30dCents: 450000,
        co2SavedKg: 900,
        foodWasteAvoidedKg: 600,
      },
      ordersTrend: [
        { month: 'Jan', orders: 10, revenueCents: 1000, co2Kg: 5 },
        { month: 'Feb', orders: 20, revenueCents: 2000, co2Kg: 8 },
      ],
      topProducers: [{ name: 'Hof A', revenueCents: 50000, orders: 30 }],
      categoryMix: [
        { category: 'Gemüse', value: 40 },
        { category: 'Obst', value: 20 },
      ],
      co2Cumulative: [
        { month: 'Jan', orders: 10, revenueCents: 1000, co2Kg: 5 },
        { month: 'Feb', orders: 20, revenueCents: 2000, co2Kg: 13 },
      ],
      pickupHeatmap: [
        { weekday: 'Mo', location: 'Markt', pickups: 5 },
        { weekday: 'Di', location: 'Markt', pickups: 8 },
      ],
    },
  }),
}));

// Recharts needs a size in jsdom
class RO {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', RO);

describe('MunicipalDashboard', () => {
  it('renders KPIs and heatmap', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <MunicipalDashboard />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByTestId('municipal-dashboard')).toBeInTheDocument();
    expect(screen.getByTestId('municipal-kpis')).toHaveTextContent('50');
    expect(screen.getByTestId('municipal-kpis')).toHaveTextContent('Erzeuger');
    expect(screen.getByText('Mock-Daten (Beta)')).toBeInTheDocument();
    expect(screen.getByTestId('pickup-heatmap')).toBeInTheDocument();
  });
});
