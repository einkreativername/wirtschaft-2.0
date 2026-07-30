import { describe, it, expect, vi, beforeEach } from 'vitest';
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
  useMyPilot: () => ({ data: undefined, isLoading: false }),
  usePilotKpi: () => ({ data: undefined }),
  useOfflineReport: () => ({ data: undefined }),
  useTransitionPilot: () => ({ mutate: vi.fn(), isPending: false }),
  useEdgeNodes: () => ({ data: { nodes: [] }, isLoading: false }),
  useEdgeNodeHeartbeat: () => ({ mutate: vi.fn(), isPending: false }),
  useDecommissionEdgeNode: () => ({ mutate: vi.fn(), isPending: false }),
  useCreatePilot: () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false }),
  useUpdatePilot: () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false }),
  useCreateEdgeNode: () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false }),
  useUpdateEdgeNode: () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false }),
}));

class RO {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', RO);

beforeEach(() => {
  // Default brand = forest (legacy mock dashboard)
  document.documentElement.setAttribute('data-brand', 'forest');
});

describe('MunicipalDashboard (standard brand)', () => {
  it('renders KPIs and charts', () => {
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
    expect(screen.getByText('Bestellungen pro Monat')).toBeInTheDocument();
    expect(screen.getByText('Top-Erzeuger (30d)')).toBeInTheDocument();
  });
});

describe('MunicipalDashboard (Dorflife brand)', () => {
  beforeEach(() => {
    document.documentElement.setAttribute('data-brand', 'dorflife');
  });

  it('renders Dorflife-View with Pilot-Onboarding when no pilot exists', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <MunicipalDashboard />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByTestId('municipal-dorflife')).toBeInTheDocument();
    expect(screen.getByTestId('pilot-onboarding')).toBeInTheDocument();
    expect(screen.getByTestId('pilot-region-form')).toBeInTheDocument();
  });
});
