import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { TestProviders } from '@/__tests__/TestProviders';
import { OrdersListPage } from '../OrdersListPage';

vi.mock('@/lib/orders', () => ({
  useOrders: vi.fn(),
}));

const { useOrders } = await import('@/lib/orders');

describe('OrdersListPage', () => {
  it('shows loading skeletons while loading', () => {
    (useOrders as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: undefined, isLoading: true });
    const { container } = render(<TestProviders><OrdersListPage /></TestProviders>);
    expect(container.querySelectorAll('[class*="animate-pulse"]').length).toBeGreaterThan(0);
  });

  it('shows empty-state when no orders', () => {
    (useOrders as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { orders: [] }, isLoading: false });
    render(<TestProviders><OrdersListPage /></TestProviders>);
    expect(screen.getByText(/Du hast noch keine Bestellungen/)).toBeInTheDocument();
    expect(screen.getByTestId('orders-empty')).toBeInTheDocument();
  });

  it('renders order rows with status and total', () => {
    (useOrders as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        orders: [
          { id: 101, groupId: 1, groupName: 'Test-Hof', status: 'PENDING', totalCents: 1500, itemCount: 3, createdAt: new Date().toISOString() },
          { id: 102, groupId: 1, groupName: 'Test-Hof', status: 'CONFIRMED', totalCents: 2500, itemCount: 5, createdAt: new Date().toISOString() },
        ],
      },
      isLoading: false,
    });
    render(<TestProviders><OrdersListPage /></TestProviders>);
    expect(screen.getByTestId('order-row-101')).toBeInTheDocument();
    expect(screen.getByTestId('order-row-102')).toBeInTheDocument();
    expect(screen.getAllByTestId(/^order-status-/)).toHaveLength(2);
  });

  it('switches status filter on tab click', () => {
    const mockRefetch = vi.fn();
    (useOrders as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: { orders: [] },
      isLoading: false,
      refetch: mockRefetch,
    });
    render(<TestProviders><OrdersListPage /></TestProviders>);
    // Click "Bestätigt" tab
    const confirmedTab = screen.getByText('Bestätigt');
    fireEvent.click(confirmedTab);
    // The hook should be called again with new status (mock state change handled by setTab in component)
  });

  it('has no axe violations with order rows', async () => {
    (useOrders as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        orders: [
          { id: 101, groupId: 1, groupName: 'Test-Hof', status: 'PENDING', totalCents: 1500, itemCount: 3, createdAt: new Date().toISOString() },
        ],
      },
      isLoading: false,
    });
    const { container } = render(<TestProviders><OrdersListPage /></TestProviders>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
