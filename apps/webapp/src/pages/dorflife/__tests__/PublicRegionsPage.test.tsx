import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Mock der usePublicRegions Hook bevor PublicRegionsPage importiert wird
vi.mock('../../../lib/public-regions.js', () => ({
  usePublicRegions: vi.fn(),
}));

import { PublicRegionsPage } from '../PublicRegionsPage.js';
import { usePublicRegions } from '../../../lib/public-regions.js';

const mockedUsePublicRegions = vi.mocked(usePublicRegions);

function wrap(ui: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('<PublicRegionsPage />', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('zeigt Skeletons während Loading', () => {
    mockedUsePublicRegions.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      error: null,
    } as unknown as ReturnType<typeof usePublicRegions>);

    wrap(<PublicRegionsPage />);
    expect(screen.getByTestId('loading-grid')).toBeInTheDocument();
  });

  it('zeigt Empty-State wenn keine Regionen', () => {
    mockedUsePublicRegions.mockReturnValue({
      data: { regions: [] },
      isLoading: false,
      isError: false,
      error: null,
    } as unknown as ReturnType<typeof usePublicRegions>);

    wrap(<PublicRegionsPage />);
    expect(screen.getByTestId('empty-state')).toBeInTheDocument();
    expect(screen.getByText(/keine Pilot-Regionen/)).toBeInTheDocument();
  });

  it('zeigt Region-Cards bei Daten', async () => {
    mockedUsePublicRegions.mockReturnValue({
      data: {
        regions: [
          {
            slug: 'bergdorf',
            name: 'Bergdorf',
            state: 'BY',
            population: 5000,
            offlineGuaranteeHours: 48,
            edgeNodeCount: 3,
            activeEdgeNodeCount: 3,
            status: 'HEALTHY',
            lastHeartbeatAt: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
          },
        ],
      },
      isLoading: false,
      isError: false,
      error: null,
    } as unknown as ReturnType<typeof usePublicRegions>);

    wrap(<PublicRegionsPage />);

    await waitFor(() => {
      expect(screen.getByTestId('regions-grid')).toBeInTheDocument();
    });
    expect(screen.getByTestId('region-card-bergdorf')).toBeInTheDocument();
    expect(screen.getByText('Bergdorf')).toBeInTheDocument();
    expect(screen.getByText('BY · 5.000 Einwohner')).toBeInTheDocument();
    expect(screen.getByTestId('status-HEALTHY')).toBeInTheDocument();
    expect(screen.getByText('3 / 3')).toBeInTheDocument();
  });

  it('zeigt Error-Alert bei Fetch-Fehler', () => {
    mockedUsePublicRegions.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error('Network down'),
    } as unknown as ReturnType<typeof usePublicRegions>);

    wrap(<PublicRegionsPage />);
    expect(screen.getByTestId('error-alert')).toBeInTheDocument();
    expect(screen.getByText(/Network down/)).toBeInTheDocument();
  });

  it('zeigt OFFLINE-Status mit roter Badge', () => {
    mockedUsePublicRegions.mockReturnValue({
      data: {
        regions: [
          {
            slug: 'dorf-off',
            name: 'Offline-Dorf',
            state: null,
            population: null,
            offlineGuaranteeHours: 48,
            edgeNodeCount: 1,
            activeEdgeNodeCount: 0,
            status: 'OFFLINE',
            lastHeartbeatAt: new Date(Date.now() - 50 * 60 * 60 * 1000).toISOString(),
          },
        ],
      },
      isLoading: false,
      isError: false,
      error: null,
    } as unknown as ReturnType<typeof usePublicRegions>);

    wrap(<PublicRegionsPage />);
    const badge = screen.getByTestId('status-OFFLINE');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveTextContent('Offline');
  });
});
