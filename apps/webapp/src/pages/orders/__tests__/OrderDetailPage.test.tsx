import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useParams } from 'react-router-dom';
import { TestProviders } from '@/__tests__/TestProviders';
import { OrderDetailPage } from '../OrderDetailPage';

vi.mock('@/lib/orders', () => ({
  useOrder: vi.fn(),
  useCancelOrder: vi.fn(() => ({ mutate: vi.fn() })),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useParams: vi.fn() };
});

const { useOrder } = await import('@/lib/orders');

describe('OrderDetailPage', () => {
  it('shows loading skeleton when isLoading', () => {
    (useParams as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ id: '123' });
    (useOrder as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: undefined, isLoading: true });
    const { container } = render(<TestProviders><OrderDetailPage /></TestProviders>);
    expect(container.querySelectorAll('[class*="animate-pulse"]').length).toBeGreaterThan(0);
  });

  it('shows "not found" message when order is null', () => {
    (useParams as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ id: '999' });
    (useOrder as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: null, isLoading: false });
    render(<TestProviders><OrderDetailPage /></TestProviders>);
    expect(screen.getByText(/Bestellung nicht gefunden/)).toBeInTheDocument();
  });

  it('shows order details, timeline, items + total', () => {
    (useParams as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ id: '50' });
    (useOrder as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        id: 50,
        consumerId: 1,
        groupId: 1,
        groupName: 'Test-Hof',
        status: 'CONFIRMED',
        totalCents: 2100,
        subtotalCents: 2000,
        platformFeeCents: 100,
        currency: 'EUR',
        stripePaymentIntentId: 'pi_test_123',
        billingAddress: { name: 'Max Mustermann', street: 'Musterstr 1', city: 'Konstanz', zip: '78462', country: 'DE' },
        items: [
          { id: 1, productId: 100, productName: 'Apfel', quantity: 2, unitPriceCents: 1000, totalCents: 2000 },
        ],
        createdAt: new Date().toISOString(),
        confirmedAt: new Date().toISOString(),
      },
      isLoading: false,
    });
    render(<TestProviders><OrderDetailPage /></TestProviders>);
    expect(screen.getByTestId('order-header')).toBeInTheDocument();
    expect(screen.getByTestId('order-timeline').children.length).toBeGreaterThan(0);
    expect(screen.getByTestId('order-item-1')).toBeInTheDocument();
    expect(screen.getByTestId('order-total')).toHaveTextContent('21.00 €');
  });

  it('shows cancel button for PENDING orders', () => {
    (useParams as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ id: '50' });
    (useOrder as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        id: 50, consumerId: 1, groupId: 1, groupName: 'X', status: 'PENDING',
        totalCents: 1000, subtotalCents: 1000, platformFeeCents: 0, currency: 'EUR',
        stripePaymentIntentId: null,
        billingAddress: { name: 'X', street: 'Y', city: 'Z', zip: '1', country: 'DE' },
        items: [],
        createdAt: new Date().toISOString(),
      },
      isLoading: false,
    });
    render(<TestProviders><OrderDetailPage /></TestProviders>);
    expect(screen.getByTestId('cancel-order-button')).toBeInTheDocument();
  });

  it('hides cancel button for COMPLETED orders', () => {
    (useParams as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ id: '50' });
    (useOrder as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        id: 50, consumerId: 1, groupId: 1, groupName: 'X', status: 'COMPLETED',
        totalCents: 1000, subtotalCents: 1000, platformFeeCents: 0, currency: 'EUR',
        stripePaymentIntentId: null,
        billingAddress: { name: 'X', street: 'Y', city: 'Z', zip: '1', country: 'DE' },
        items: [],
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
      },
      isLoading: false,
    });
    render(<TestProviders><OrderDetailPage /></TestProviders>);
    expect(screen.queryByTestId('cancel-order-button')).not.toBeInTheDocument();
  });
});
