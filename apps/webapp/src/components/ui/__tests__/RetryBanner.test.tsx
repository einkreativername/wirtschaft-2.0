import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RetryBanner } from '../RetryBanner';

vi.mock('@/lib/useOnlineStatus', () => ({
  useOnlineStatus: vi.fn(),
}));

import { useOnlineStatus } from '@/lib/useOnlineStatus';
const useOnlineStatusMock = useOnlineStatus as unknown as ReturnType<typeof vi.fn>;

function renderWithQuery(ui: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('RetryBanner (W13-1)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when online', () => {
    useOnlineStatusMock.mockReturnValue(true);
    const { container } = renderWithQuery(<RetryBanner />);
    expect(container.firstChild).toBeNull();
  });

  it('renders banner when offline', () => {
    useOnlineStatusMock.mockReturnValue(false);
    renderWithQuery(<RetryBanner />);
    const banner = screen.getByTestId('retry-banner');
    expect(banner).toBeInTheDocument();
    expect(banner).toHaveAttribute('role', 'status');
    expect(banner).toHaveTextContent(/Verbindung fehlgeschlagen/);
  });

  it('shows retry button when offline', () => {
    useOnlineStatusMock.mockReturnValue(false);
    renderWithQuery(<RetryBanner />);
    const btn = screen.getByTestId('retry-banner-retry');
    expect(btn).toBeInTheDocument();
    expect(btn).toHaveTextContent(/Jetzt erneut versuchen/);
  });

  it('clicking retry button does not throw', () => {
    useOnlineStatusMock.mockReturnValue(false);
    renderWithQuery(<RetryBanner />);
    const btn = screen.getByTestId('retry-banner-retry');
    expect(() => fireEvent.click(btn)).not.toThrow();
  });
});
