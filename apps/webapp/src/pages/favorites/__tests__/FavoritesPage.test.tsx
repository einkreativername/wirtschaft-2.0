import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TestProviders } from '@/__tests__/TestProviders';
import { FavoritesPage } from '../FavoritesPage';

vi.mock('@/lib/favorites', () => ({
  useFavorites: vi.fn(),
  useToggleFavorite: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}));

const { useFavorites } = await import('@/lib/favorites');

describe('FavoritesPage', () => {
  it('shows empty state when no favorites', () => {
    (useFavorites as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: { groups: [], products: [], totalGroups: 0, totalProducts: 0, page: 1, limit: 20 },
      isLoading: false,
    });
    render(<TestProviders><FavoritesPage /></TestProviders>);
    expect(screen.getByTestId('favorites-empty')).toBeInTheDocument();
  });

  it('shows group favorites', () => {
    (useFavorites as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        groups: [
          { id: 1, targetType: 'group', targetId: 100, createdAt: new Date().toISOString(), name: 'Bioland Hof' },
        ],
        products: [],
        totalGroups: 1, totalProducts: 0, page: 1, limit: 20,
      },
      isLoading: false,
    });
    render(<TestProviders><FavoritesPage /></TestProviders>);
    expect(screen.getByTestId('favorites-list')).toBeInTheDocument();
    expect(screen.getByTestId('favorite-group-100')).toBeInTheDocument();
    expect(screen.getByText('Bioland Hof')).toBeInTheDocument();
  });

  it('shows product favorites with price', () => {
    (useFavorites as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        groups: [],
        products: [
          { id: 2, targetType: 'product', targetId: 50, createdAt: new Date().toISOString(), name: 'Bio-Apfel', priceCents: 500, unit: 'kg', groupName: 'Bioland Hof' },
        ],
        totalGroups: 0, totalProducts: 1, page: 1, limit: 20,
      },
      isLoading: false,
    });
    render(<TestProviders><FavoritesPage /></TestProviders>);
    expect(screen.getByTestId('favorite-product-50')).toBeInTheDocument();
    expect(screen.getByText('Bio-Apfel')).toBeInTheDocument();
    expect(screen.getByText('5.00 €')).toBeInTheDocument();
  });

  it('shows loading skeleton when isLoading=true', () => {
    (useFavorites as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: undefined, isLoading: true,
    });
    const { container } = render(<TestProviders><FavoritesPage /></TestProviders>);
    expect(container.querySelectorAll('[class*="animate-pulse"]').length).toBeGreaterThan(0);
  });
});
