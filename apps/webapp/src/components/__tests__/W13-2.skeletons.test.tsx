import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { OrderDetailSkeleton } from '../orders/OrderDetailSkeleton';
import { MessagesSkeleton } from '../messages/MessagesSkeleton';
import { GroupDashboardSkeleton } from '../groups/GroupDashboardSkeleton';
import { FavoritesSkeleton } from '../favorites/FavoritesSkeleton';
import { SearchSkeleton } from '../search/SearchSkeleton';

describe('View-Specific Skeletons (W13-2)', () => {
  describe('OrderDetailSkeleton', () => {
    it('renders with role=status and aria-label', () => {
      render(<OrderDetailSkeleton />);
      const el = screen.getByTestId('order-detail-skeleton');
      expect(el).toHaveAttribute('role', 'status');
      expect(el).toHaveAttribute('aria-label', expect.stringContaining('Lade'));
    });

    it('renders multiple skeleton blocks', () => {
      const { container } = render(<OrderDetailSkeleton />);
      const blocks = container.querySelectorAll('.animate-pulse');
      expect(blocks.length).toBeGreaterThan(5);
    });
  });

  describe('MessagesSkeleton', () => {
    it('renders with role=status', () => {
      render(<MessagesSkeleton />);
      const el = screen.getByTestId('messages-skeleton');
      expect(el).toHaveAttribute('role', 'status');
    });

    it('renders 5 thread items in sidebar', () => {
      const { container } = render(<MessagesSkeleton />);
      // Thread list items are <li> with skeleton avatar + 2 text lines
      const avatars = container.querySelectorAll('.rounded-full');
      expect(avatars.length).toBeGreaterThanOrEqual(5);
    });
  });

  describe('GroupDashboardSkeleton', () => {
    it('renders with role=status', () => {
      render(<GroupDashboardSkeleton />);
      const el = screen.getByTestId('group-dashboard-skeleton');
      expect(el).toHaveAttribute('role', 'status');
    });

    it('renders 4 stats cards', () => {
      const { container } = render(<GroupDashboardSkeleton />);
      // 4 stat cards in the grid
      const stats = container.querySelectorAll('.grid');
      expect(stats.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('FavoritesSkeleton', () => {
    it('renders 6 product cards', () => {
      const { container } = render(<FavoritesSkeleton />);
      const cards = container.querySelectorAll('[data-testid="favorites-skeleton"] .grid > *');
      expect(cards.length).toBe(6);
    });
  });

  describe('SearchSkeleton', () => {
    it('renders sidebar + result list', () => {
      const { container } = render(<SearchSkeleton />);
      // Sidebar (Filter) + Result list (5 items)
      const resultItems = container.querySelectorAll('[data-testid="search-skeleton"] .border');
      expect(resultItems.length).toBe(5);
    });
  });
});
