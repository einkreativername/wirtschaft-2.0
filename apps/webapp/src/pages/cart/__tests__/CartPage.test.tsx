import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { TestProviders } from '@/__tests__/TestProviders';
import { CartPage } from '../CartPage';

vi.mock('@/lib/cart', () => ({
  useCart: vi.fn(),
  useUpdateCartItem: vi.fn(() => ({ mutate: vi.fn() })),
  useRemoveCartItem: vi.fn(() => ({ mutate: vi.fn() })),
  useClearCart: vi.fn(() => ({ mutate: vi.fn() })),
}));

const { useCart } = await import('@/lib/cart');

describe('CartPage', () => {
  it('shows empty-state when cart is empty', () => {
    (useCart as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { items: [], totalCents: 0 }, isLoading: false });
    render(<TestProviders><CartPage /></TestProviders>);
    expect(screen.getByText(/Dein Warenkorb ist leer/)).toBeInTheDocument();
  });

  it('shows loading skeleton when isLoading=true', () => {
    (useCart as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: undefined, isLoading: true });
    const { container } = render(<TestProviders><CartPage /></TestProviders>);
    // Skeleton elements rendered
    expect(container.querySelectorAll('[class*="animate-pulse"]').length).toBeGreaterThan(0);
  });

  it('shows items + total when cart has items', () => {
    (useCart as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        items: [{ id: 1, productId: 100, productName: 'Apfel', quantity: 3, unitPriceCents: 500, groupId: 1 }],
        totalCents: 1500,
      },
      isLoading: false,
    });
    render(<TestProviders><CartPage /></TestProviders>);
    expect(screen.getByText('Apfel')).toBeInTheDocument();
    expect(screen.getByTestId('cart-item-qty-1')).toHaveTextContent('3');
    expect(screen.getByTestId('cart-total')).toHaveTextContent('15.75 €'); // 1500 + 5% fee = 1575
  });

  it('has no axe violations with cart items', async () => {
    (useCart as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        items: [{ id: 1, productId: 100, productName: 'Apfel', quantity: 3, unitPriceCents: 500, groupId: 1 }],
        totalCents: 1500,
      },
      isLoading: false,
    });
    const { container } = render(<TestProviders><CartPage /></TestProviders>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
