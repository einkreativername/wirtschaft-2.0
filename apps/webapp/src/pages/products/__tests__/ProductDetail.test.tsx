import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { axe } from 'vitest-axe';
import { TestProviders } from '@/__tests__/TestProviders';
import { useAddToCart } from '@/lib/cart';
import { ProductDetail } from '../ProductDetail';

vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQuery: vi.fn(),
}));

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-router-dom')>()),
  useParams: vi.fn(),
}));

vi.mock('@/lib/auth-context', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/auth-context')>()),
  useAuth: () => ({ api: { request: vi.fn() } }),
}));

vi.mock('@/lib/cart', () => ({ useAddToCart: vi.fn() }));
vi.mock('@/lib/reviews', () => ({ useProductRating: () => ({ data: undefined }) }));
vi.mock('@/components/reviews/ReviewsSection', () => ({
  ReviewsSection: () => <section aria-label="Bewertungen" />,
}));

const productData = {
  product: {
    id: 42,
    name: 'Bio-Äpfel',
    description: 'Frisch aus der Region',
    priceCents: 350,
    unit: 'kg',
    category: 'OBST',
    isOrganic: true,
    stockQuantity: 20,
  },
};

describe('ProductDetail', () => {
  beforeEach(() => {
    vi.mocked(useParams).mockReturnValue({ id: '42' });
    vi.mocked(useQuery).mockReturnValue({ data: productData, isLoading: false, error: null } as ReturnType<typeof useQuery>);
    vi.mocked(useAddToCart).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      isSuccess: false,
      isError: false,
    } as unknown as ReturnType<typeof useAddToCart>);
  });

  it('adds the current product to the cart', () => {
    const mutate = vi.fn();
    vi.mocked(useAddToCart).mockReturnValue({ mutate, isPending: false, isSuccess: false, isError: false } as unknown as ReturnType<typeof useAddToCart>);
    render(<TestProviders><ProductDetail /></TestProviders>);

    const button = screen.getByRole('button', { name: /^In den Warenkorb$/ });
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(mutate).toHaveBeenCalledWith({ productId: 42, quantity: 1 });
  });

  it('has no axe violations in the loaded product view', async () => {
    const { container } = render(<TestProviders><ProductDetail /></TestProviders>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
