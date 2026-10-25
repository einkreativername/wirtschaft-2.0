import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useQuery } from '@tanstack/react-query';
import { axe } from 'vitest-axe';
import { TestProviders } from '@/__tests__/TestProviders';
import { DiscoverPage } from '../DiscoverPage';

vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQuery: vi.fn(),
}));

vi.mock('@/lib/auth-context', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/auth-context')>()),
  useAuth: () => ({ api: { request: vi.fn() } }),
}));

vi.mock('@/lib/useUserLocation', () => ({
  useUserLocation: () => ({
    position: null,
    konstantz: { lat: 47.66, lng: 9.17 },
    konstantzRadiusKm: 50,
  }),
}));

describe('DiscoverPage accessibility', () => {
  it('exposes product cards as keyboard-accessible product links', () => {
    vi.mocked(useQuery).mockReturnValue({
      data: {
        groups: [],
        products: [
          { id: 42, name: 'Bio-Äpfel', category: 'OBST', priceCents: 350, unit: 'kg', distanceKm: 0.4 },
        ],
        center: { lat: 47.66, lng: 9.17 },
        radiusKm: 50,
      },
      isLoading: false,
      error: null,
    } as ReturnType<typeof useQuery>);

    render(
      <TestProviders initialEntries={['/discover']}>
        <DiscoverPage />
      </TestProviders>,
    );

    const links = screen.getAllByRole('link', { name: /Bio-Äpfel/ });
    expect(links).toHaveLength(2);
    for (const link of links) {
      expect(link).toHaveAttribute('href', '/products/42');
    }
  });

  it('exposes group map selection as an accessible toggle button', () => {
    vi.mocked(useQuery).mockReturnValue({
      data: {
        groups: [
          { id: 7, name: 'Bioland Hof', type: 'BUSINESS', subcategory: 'LANDWIRTSCHAFT', latitude: 47.66, longitude: 9.17, distanceKm: 0.4, isVerified: true },
        ],
        products: [],
        center: { lat: 47.66, lng: 9.17 },
        radiusKm: 50,
      },
      isLoading: false,
      error: null,
    } as ReturnType<typeof useQuery>);

    render(
      <TestProviders initialEntries={['/discover']}>
        <DiscoverPage />
      </TestProviders>,
    );

    const buttons = screen.getAllByRole('button', { name: 'Bioland Hof auf Karte anzeigen' });
    expect(buttons).toHaveLength(2);
    fireEvent.click(buttons[0]);
    expect(buttons[0]).toHaveAttribute('aria-pressed', 'true');
  });

  it('has no axe violations in the loaded results view', async () => {
    vi.mocked(useQuery).mockReturnValue({
      data: {
        groups: [
          { id: 7, name: 'Bioland Hof', type: 'BUSINESS', subcategory: 'LANDWIRTSCHAFT', latitude: 47.66, longitude: 9.17, distanceKm: 0.4, isVerified: true },
        ],
        products: [
          { id: 42, name: 'Bio-Äpfel', category: 'OBST', priceCents: 350, unit: 'kg', distanceKm: 0.4 },
        ],
        center: { lat: 47.66, lng: 9.17 },
        radiusKm: 50,
      },
      isLoading: false,
      error: null,
    } as ReturnType<typeof useQuery>);

    const { container } = render(
      <TestProviders initialEntries={['/discover']}>
        <DiscoverPage />
      </TestProviders>,
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
