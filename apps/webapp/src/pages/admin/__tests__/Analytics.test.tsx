/**
 * Analytics-Page Tests (Welle 11 #11-6)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { AnalyticsPage } from '../Analytics.js';

const mockFetch = vi.fn();
const mockApi = { request: vi.fn() };

vi.mock('../../../lib/auth-context.js', () => ({
  useAuth: () => ({ api: mockApi }),
}));

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <AnalyticsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AnalyticsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows not-configured banner when Plausible env not set', async () => {
    mockApi.request.mockResolvedValue({
      configured: false,
      period: '7d',
      events: [],
    });

    renderPage();
    await waitFor(() => {
      expect(screen.getByTestId('not-configured')).toBeInTheDocument();
    });
    expect(screen.getByText(/Plausible nicht konfiguriert/)).toBeInTheDocument();
  });

  it('renders top-events list when configured', async () => {
    mockApi.request.mockResolvedValue({
      configured: true,
      period: '7d',
      events: [
        { name: 'login', count: 42 },
        { name: 'signup', count: 10 },
      ],
    });

    renderPage();
    await waitFor(() => {
      expect(screen.getByTestId('top-events-card')).toBeInTheDocument();
    });
    expect(screen.getByTestId('event-login')).toBeInTheDocument();
    expect(screen.getByTestId('event-signup')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
  });

  it('shows empty state when no events in period', async () => {
    mockApi.request.mockResolvedValue({
      configured: true,
      period: '7d',
      events: [],
    });

    renderPage();
    await waitFor(() => {
      expect(screen.getByText(/Keine Events im gewählten Zeitraum/)).toBeInTheDocument();
    });
  });

  it('switches period on button click', async () => {
    mockApi.request.mockResolvedValue({
      configured: true,
      period: '7d',
      events: [],
    });

    renderPage();
    const btn30d = screen.getByTestId('period-30d');
    fireEvent.click(btn30d);

    await waitFor(() => {
      expect(mockApi.request).toHaveBeenCalledWith(expect.stringContaining('period=30d'));
    });
  });

  it('shows trend chart when event is selected', async () => {
    mockApi.request.mockImplementation(async (url: string) => {
      if (url.includes('event=')) {
        return {
          configured: true,
          period: '7d',
          events: [],
          trend: [
            { date: '2026-08-01', count: 3 },
            { date: '2026-08-02', count: 5 },
          ],
        };
      }
      return {
        configured: true,
        period: '7d',
        events: [{ name: 'signup', count: 8 }],
      };
    });

    renderPage();
    await waitFor(() => {
      expect(screen.getByTestId('event-signup')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('event-signup'));

    await waitFor(() => {
      expect(screen.getByTestId('trend-card')).toBeInTheDocument();
    });
    expect(screen.getByTestId('trend-chart')).toBeInTheDocument();
  });

  it('toggles off trend chart when same event is clicked again', async () => {
    mockApi.request.mockResolvedValue({
      configured: true,
      period: '7d',
      events: [{ name: 'signup', count: 8 }],
    });

    renderPage();
    await waitFor(() => {
      expect(screen.getByTestId('event-signup')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('event-signup'));
    await waitFor(() => {
      expect(screen.getByTestId('trend-card')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('event-signup'));
    await waitFor(() => {
      expect(screen.queryByTestId('trend-card')).not.toBeInTheDocument();
    });
  });
});

// Suppress unused warning - mockFetch is kept for future use
void mockFetch;
