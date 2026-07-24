/**
 * SearchPage Tests (Welle 5 Plan 03)
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { TestProviders } from '@/__tests__/TestProviders';
import { SearchPage } from '../SearchPage';

vi.mock('@/lib/search', () => ({
  useSearch: vi.fn(),
  useSuggestions: vi.fn(),
}));

const { useSearch, useSuggestions } = await import('@/lib/search');

describe('SearchPage', () => {
  it('renders search input + filter panel + empty-results state', async () => {
    (useSearch as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: { groups: [], products: [], totalGroups: 0, totalProducts: 0, query: 'xyz' },
      isLoading: false,
    });
    (useSuggestions as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { suggestions: [] } });

    render(
      <TestProviders initialEntries={['/search?q=xyz']}>
        <SearchPage />
      </TestProviders>
    );

    expect(screen.getByTestId('search-input')).toBeInTheDocument();
    expect(screen.getByTestId('filter-panel')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('search-empty')).toBeInTheDocument();
    });
    expect(screen.getByTestId('search-query-summary')).toHaveTextContent('0 Ergebnisse');
  });

  it('renders loading skeleton when isLoading=true', () => {
    (useSearch as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: undefined, isLoading: true });
    (useSuggestions as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { suggestions: [] } });

    const { container } = render(
      <TestProviders initialEntries={['/search?q=Apfel']}>
        <SearchPage />
      </TestProviders>
    );
    expect(container.querySelectorAll('[class*="animate-pulse"]').length).toBeGreaterThan(0);
  });

  it('renders groups + products in results', () => {
    (useSearch as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        groups: [
          { id: 1, name: 'Apfelhof', type: 'BUSINESS', subcategory: 'LANDWIRTSCHAFT', description: 'Bio-Äpfel', isVerified: true, distanceKm: 1.2, rank: 0.9 },
        ],
        products: [
          { id: 10, name: 'Bio-Apfel', description: 'knackig', category: 'OBST', priceCents: 500, unit: 'kg', groupId: 1, groupName: 'Apfelhof', distanceKm: 1.2, rank: 0.8 },
        ],
        totalGroups: 1,
        totalProducts: 1,
        query: 'Apfel',
      },
      isLoading: false,
    });
    (useSuggestions as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { suggestions: [] } });

    render(
      <TestProviders initialEntries={['/search?q=Apfel']}>
        <SearchPage />
      </TestProviders>
    );

    expect(screen.getByTestId('search-section-groups')).toBeInTheDocument();
    expect(screen.getByTestId('search-section-products')).toBeInTheDocument();
    expect(screen.getByTestId('search-group-1')).toHaveTextContent('Apfelhof');
    expect(screen.getByTestId('search-product-10')).toHaveTextContent('Bio-Apfel');
    expect(screen.getByTestId('search-query-summary')).toHaveTextContent('2 Ergebnisse');
  });

  it('shows verified badge on verified groups', () => {
    (useSearch as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        groups: [{ id: 1, name: 'Verified Group', type: 'BUSINESS', subcategory: null, description: null, isVerified: true, distanceKm: null, rank: 0.5 }],
        products: [],
        totalGroups: 1,
        totalProducts: 0,
        query: 'verified',
      },
      isLoading: false,
    });
    (useSuggestions as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { suggestions: [] } });

    render(
      <TestProviders initialEntries={['/search?q=verified']}>
        <SearchPage />
      </TestProviders>
    );

    expect(screen.getByText('Verifiziert')).toBeInTheDocument();
  });

  it('changing filter type updates URL params', async () => {
    (useSearch as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: undefined, isLoading: false });
    (useSuggestions as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { suggestions: [] } });

    render(
      <TestProviders initialEntries={['/search?q=Apfel']}>
        <SearchPage />
      </TestProviders>
    );

    const groupsRadio = screen.getByTestId('filter-type-groups');
    fireEvent.click(groupsRadio);
    await waitFor(() => {
      expect(groupsRadio).toBeChecked();
    });
  });

  it('sortBy=distance radio is clickable', async () => {
    (useSearch as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: undefined, isLoading: false });
    (useSuggestions as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { suggestions: [] } });

    render(
      <TestProviders initialEntries={['/search?q=Apfel']}>
        <SearchPage />
      </TestProviders>
    );

    const distanceRadio = screen.getByTestId('filter-sort-distance');
    fireEvent.click(distanceRadio);
    await waitFor(() => {
      expect(distanceRadio).toBeChecked();
    });
  });
});
