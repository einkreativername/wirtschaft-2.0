import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TestProviders } from '@/__tests__/TestProviders';
import { ReviewsSection } from '../ReviewsSection';

vi.mock('@/lib/reviews', () => ({
  useProductReviews: vi.fn(),
  useProductRating: vi.fn(),
  useCreateReview: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useDeleteReview: vi.fn(() => ({ mutate: vi.fn() })),
  useToggleHelpful: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}));

const { useProductReviews, useProductRating } = await import('@/lib/reviews');

describe('ReviewsSection', () => {
  it('shows empty state when no reviews', () => {
    (useProductRating as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: { rating: { productId: 1, reviewCount: 0, avgRating: 0, minRating: null, maxRating: null, count5: 0, count4: 0, count3: 0, count2: 0, count1: 0 } },
    });
    (useProductReviews as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: { items: [], total: 0, page: 1, limit: 10 },
      isLoading: false,
    });
    render(<TestProviders><ReviewsSection productId={1} /></TestProviders>);
    expect(screen.getByTestId('reviews-section')).toBeInTheDocument();
    expect(screen.getByTestId('reviews-empty')).toBeInTheDocument();
  });

  it('shows rating aggregate when reviews exist', () => {
    (useProductRating as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: { rating: { productId: 1, reviewCount: 3, avgRating: 4.5, minRating: 4, maxRating: 5, count5: 2, count4: 1, count3: 0, count2: 0, count1: 0 } },
    });
    (useProductReviews as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        items: [
          { id: 1, productId: 1, userId: 5, rating: 5, title: 'Top', body: 'Lecker', createdAt: new Date().toISOString(), userFirstName: 'Max', userLastName: 'M' },
          { id: 2, productId: 1, userId: 6, rating: 4, title: null, body: 'Gut', createdAt: new Date().toISOString(), userFirstName: 'Anna', userLastName: 'B' },
        ],
        total: 2, page: 1, limit: 10,
      },
      isLoading: false,
    });
    render(<TestProviders><ReviewsSection productId={1} /></TestProviders>);
    expect(screen.getByTestId('rating-aggregate')).toBeInTheDocument();
    expect(screen.getByTestId('avg-rating')).toHaveTextContent('4.5');
    expect(screen.getByTestId('reviews-list')).toBeInTheDocument();
    expect(screen.getByTestId('review-1')).toBeInTheDocument();
    expect(screen.getByTestId('review-2')).toBeInTheDocument();
  });

  it('does not show aggregate when no reviews', () => {
    (useProductRating as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: { rating: { productId: 1, reviewCount: 0, avgRating: 0, minRating: null, maxRating: null, count5: 0, count4: 0, count3: 0, count2: 0, count1: 0 } },
    });
    (useProductReviews as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: { items: [], total: 0, page: 1, limit: 10 },
      isLoading: false,
    });
    render(<TestProviders><ReviewsSection productId={1} /></TestProviders>);
    expect(screen.queryByTestId('rating-aggregate')).not.toBeInTheDocument();
  });
});
