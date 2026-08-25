import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CartIcon, FavoritesIcon, MessagesIcon, OrdersIcon } from '../HeaderIcons';

vi.mock('@/lib/cart', () => ({ useCart: vi.fn() }));
vi.mock('@/lib/favorites', () => ({ useFavorites: vi.fn() }));
vi.mock('@/lib/messages', () => ({ useThreads: vi.fn() }));
vi.mock('@/lib/orders', () => ({ useOpenOrdersCount: vi.fn() }));

import { useCart } from '@/lib/cart';
import { useFavorites } from '@/lib/favorites';
import { useThreads } from '@/lib/messages';
import { useOpenOrdersCount } from '@/lib/orders';

const useCartMock = useCart as unknown as ReturnType<typeof vi.fn>;
const useFavoritesMock = useFavorites as unknown as ReturnType<typeof vi.fn>;
const useThreadsMock = useThreads as unknown as ReturnType<typeof vi.fn>;
const useOpenOrdersCountMock = useOpenOrdersCount as unknown as ReturnType<typeof vi.fn>;

function renderWithRouter(ui: React.ReactNode) {
  return render(<MemoryRouter initialEntries={['/']}>{ui}</MemoryRouter>);
}

describe('HeaderIcons (W12-14)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('CartIcon', () => {
    it('shows 0 badge when cart is empty', () => {
      useCartMock.mockReturnValue({ data: { items: [] } });
      renderWithRouter(<CartIcon />);
      const link = screen.getByTestId('header-cart');
      expect(link).toHaveAttribute('aria-label', 'Warenkorb');
      expect(screen.queryByTestId('header-cart-badge')).not.toBeInTheDocument();
    });

    it('shows count when cart has items', () => {
      useCartMock.mockReturnValue({ data: { items: [{}, {}, {}] } });
      renderWithRouter(<CartIcon />);
      expect(screen.getByTestId('header-cart-badge')).toHaveTextContent('3');
      expect(screen.getByTestId('header-cart')).toHaveAttribute('aria-label', 'Warenkorb (3)');
    });

    it('handles undefined data gracefully', () => {
      useCartMock.mockReturnValue({ data: undefined });
      renderWithRouter(<CartIcon />);
      expect(screen.getByTestId('header-cart')).toHaveAttribute('aria-label', 'Warenkorb');
    });
  });

  describe('FavoritesIcon', () => {
    it('sums totalGroups + totalProducts for the count', () => {
      useFavoritesMock.mockReturnValue({ data: { totalGroups: 3, totalProducts: 5 } });
      renderWithRouter(<FavoritesIcon />);
      expect(screen.getByTestId('header-favorites-badge')).toHaveTextContent('8');
    });

    it('shows 0 when both totals are 0', () => {
      useFavoritesMock.mockReturnValue({ data: { totalGroups: 0, totalProducts: 0 } });
      renderWithRouter(<FavoritesIcon />);
      expect(screen.queryByTestId('header-favorites-badge')).not.toBeInTheDocument();
    });
  });

  describe('MessagesIcon', () => {
    it('sums unreadCount across all threads', () => {
      useThreadsMock.mockReturnValue({
        data: { threads: [{ unreadCount: 3 }, { unreadCount: 5 }, { unreadCount: 0 }] }, // sum = 8
      });
      renderWithRouter(<MessagesIcon />);
      expect(screen.getByTestId('header-messages-badge')).toHaveTextContent('8');
      expect(screen.getByTestId('header-messages')).toHaveAttribute('aria-label', 'Nachrichten (8)');
    });

    it('caps badge at 9+ when sum >= 10', () => {
      useThreadsMock.mockReturnValue({
        data: { threads: [{ unreadCount: 7 }, { unreadCount: 5 }] }, // sum = 12
      });
      renderWithRouter(<MessagesIcon />);
      expect(screen.getByTestId('header-messages-badge')).toHaveTextContent('9+');
      expect(screen.getByTestId('header-messages')).toHaveAttribute('aria-label', 'Nachrichten (12)');
    });

    it('handles missing unreadCount gracefully', () => {
      useThreadsMock.mockReturnValue({
        data: { threads: [{ unreadCount: 3 }, {}] },
      });
      renderWithRouter(<MessagesIcon />);
      // 3 + 0 (undefined → 0) = 3
      expect(screen.getByTestId('header-messages-badge')).toHaveTextContent('3');
    });
  });

  describe('OrdersIcon', () => {
    it('uses useOpenOrdersCount directly', () => {
      useOpenOrdersCountMock.mockReturnValue(4);
      renderWithRouter(<OrdersIcon />);
      expect(screen.getByTestId('header-orders-badge')).toHaveTextContent('4');
    });

    it('hides badge when count is 0', () => {
      useOpenOrdersCountMock.mockReturnValue(0);
      renderWithRouter(<OrdersIcon />);
      expect(screen.queryByTestId('header-orders-badge')).not.toBeInTheDocument();
    });
  });
});
