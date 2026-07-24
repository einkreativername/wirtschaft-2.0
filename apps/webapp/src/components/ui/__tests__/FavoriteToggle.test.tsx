import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TestProviders } from '@/__tests__/TestProviders';
import { FavoriteToggle } from '../FavoriteToggle';

vi.mock('@/lib/favorites', () => ({
  useToggleFavorite: vi.fn(),
}));

// Mock useAuth to be authenticated
vi.mock('@/lib/auth-context', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth-context')>('@/lib/auth-context');
  return {
    ...actual,
    useAuth: () => ({
      isAuthenticated: true,
      isLoading: false,
      user: { id: 1, email: 't@t.local', firstName: 'T', lastName: 'T', role: 'CONSUMER', onboarded: true },
      api: { request: vi.fn() },
      login: vi.fn(), register: vi.fn(), logout: vi.fn(), refreshUser: vi.fn(), setOnboarded: vi.fn(),
    }),
  };
});

const { useToggleFavorite } = await import('@/lib/favorites');

describe('FavoriteToggle', () => {
  it('renders empty heart when not favorited', () => {
    (useToggleFavorite as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      mutate: vi.fn(), isPending: false,
    });
    render(<TestProviders><FavoriteToggle targetType="group" targetId={1} /></TestProviders>);
    const btn = screen.getByTestId('favorite-toggle-group-1');
    expect(btn).toBeInTheDocument();
    expect(btn).toHaveAttribute('aria-pressed', 'false');
  });

  it('renders filled heart when favorited', () => {
    (useToggleFavorite as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      mutate: vi.fn(), isPending: false,
    });
    render(<TestProviders><FavoriteToggle targetType="product" targetId={5} initialFavorited /></TestProviders>);
    const btn = screen.getByTestId('favorite-toggle-product-5');
    expect(btn).toHaveAttribute('aria-pressed', 'true');
  });

  it('calls toggle on click', () => {
    const mutate = vi.fn();
    (useToggleFavorite as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      mutate, isPending: false,
    });
    render(<TestProviders><FavoriteToggle targetType="group" targetId={3} /></TestProviders>);
    const btn = screen.getByTestId('favorite-toggle-group-3');
    fireEvent.click(btn);
    expect(mutate).toHaveBeenCalledWith(
      { targetType: 'group', targetId: 3 },
      expect.objectContaining({ onError: expect.any(Function) }),
    );
  });
});
