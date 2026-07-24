import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { PlatformSettingsPage } from '../PlatformSettings.js';

const mutate = vi.fn();
const stableData = {
  maintenanceMode: false,
  betaSignupActive: true,
  defaultProducerRadiusKm: 50,
  welcomeMessage: 'Hi',
};

vi.mock('../../../lib/admin.js', () => ({
  usePlatformSettings: () => ({
    data: stableData,
    isLoading: false,
  }),
  useUpdatePlatformSettings: () => ({ mutate, isPending: false }),
}));

describe('PlatformSettingsPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders form and saves welcome message', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <PlatformSettingsPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByTestId('platform-settings')).toBeInTheDocument();
    const welcome = screen.getByTestId('setting-welcome');
    fireEvent.change(welcome, { target: { value: 'Neue Nachricht' } });
    fireEvent.submit(screen.getByTestId('settings-form'));
    await waitFor(() => {
      expect(mutate).toHaveBeenCalledWith(
        expect.objectContaining({ welcomeMessage: 'Neue Nachricht' }),
        expect.any(Object),
      );
    });
  });
});
