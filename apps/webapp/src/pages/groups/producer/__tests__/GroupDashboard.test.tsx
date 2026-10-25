import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { useParams } from 'react-router-dom';
import { TestProviders } from '@/__tests__/TestProviders';
import { GroupDashboard } from '../GroupDashboard';

vi.mock('@/lib/groups', () => ({
  useGroup: vi.fn(),
  useGroupStats: vi.fn(),
  useGroupProducts: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useParams: vi.fn() };
});

const { useGroup, useGroupStats, useGroupProducts } = await import('@/lib/groups');

describe('GroupDashboard', () => {
  it('shows loading skeleton when isLoading', () => {
    (useParams as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ groupId: '1' });
    (useGroup as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: undefined, isLoading: true });
    (useGroupStats as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: undefined });
    (useGroupProducts as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: undefined });
    const { container } = render(<TestProviders><GroupDashboard /></TestProviders>);
    expect(container.querySelectorAll('[class*="animate-pulse"]').length).toBeGreaterThan(0);
  });

  it('shows group name + stats + quick-actions', () => {
    (useParams as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ groupId: '1' });
    (useGroup as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: { id: 1, name: 'Bauernhof Müller', type: 'BUSINESS', subcategory: 'LANDWIRTSCHAFT', isVerified: true },
      isLoading: false,
    });
    (useGroupStats as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        revenue30dCents: 10500, orderCount30d: 5, productCount: 3, customerCount: 4,
        revenueByDay: [], topProducts: [
          { productId: 100, productName: 'Apfel', revenueCents: 5000, quantity: 50 },
        ],
      },
    });
    (useGroupProducts as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { products: [] } });

    render(<TestProviders><GroupDashboard /></TestProviders>);
    expect(screen.getByText('Bauernhof Müller')).toBeInTheDocument();
    expect(screen.getByTestId('stat-revenue')).toHaveTextContent('105.00 €');
    expect(screen.getByTestId('stat-orders')).toHaveTextContent('5');
    expect(screen.getByTestId('top-products')).toBeInTheDocument();
    expect(screen.getByTestId('action-members')).toBeInTheDocument();
  });

  it('shows "not found" when group is null', () => {
    (useParams as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ groupId: '999' });
    (useGroup as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: null, isLoading: false });
    (useGroupStats as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: undefined });
    (useGroupProducts as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: undefined });
    render(<TestProviders><GroupDashboard /></TestProviders>);
    expect(screen.getByText(/Group nicht gefunden/)).toBeInTheDocument();
  });

  it('has no axe violations in the loaded dashboard', async () => {
    (useParams as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ groupId: '1' });
    (useGroup as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: { id: 1, name: 'Bauernhof Müller', type: 'BUSINESS', subcategory: 'LANDWIRTSCHAFT', isVerified: true },
      isLoading: false,
    });
    (useGroupStats as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: { revenue30dCents: 10500, orderCount30d: 5, productCount: 3, customerCount: 4, revenueByDay: [], topProducts: [] },
    });
    (useGroupProducts as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { products: [] } });
    const { container } = render(<TestProviders><GroupDashboard /></TestProviders>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
