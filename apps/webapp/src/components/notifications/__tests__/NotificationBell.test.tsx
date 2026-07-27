import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TestProviders } from '@/__tests__/TestProviders';
import { NotificationBell } from '../NotificationBell';

vi.mock('@/lib/notifications', () => ({
  useUnreadCount: vi.fn(),
  useNotifications: vi.fn(),
  useMarkRead: vi.fn(() => ({ mutate: vi.fn() })),
  useMarkAllRead: vi.fn(() => ({ mutate: vi.fn() })),
}));

vi.mock('@/lib/auth-context', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth-context')>('@/lib/auth-context');
  return {
    ...actual,
    useAuth: () => ({
      isAuthenticated: true,
      isLoading: false,
      user: { id: 1, email: 'me@wirtschaft.local', firstName: 'Me', lastName: 'X', role: 'CONSUMER', onboarded: true },
      api: { request: vi.fn() },
      login: vi.fn(), register: vi.fn(), logout: vi.fn(), refreshUser: vi.fn(), setOnboarded: vi.fn(),
    }),
  };
});

const { useUnreadCount, useNotifications } = await import('@/lib/notifications');

describe('NotificationBell', () => {
  it('renders bell icon without badge when no unread', () => {
    (useUnreadCount as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { count: 0 } });
    (useNotifications as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { items: [] }, isLoading: false });
    render(<TestProviders><NotificationBell /></TestProviders>);
    const bell = screen.getByTestId('notification-bell');
    expect(bell).toBeInTheDocument();
    expect(screen.queryByTestId('notification-bell-badge')).not.toBeInTheDocument();
  });

  it('renders badge with unread count', () => {
    (useUnreadCount as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { count: 5 } });
    (useNotifications as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { items: [] }, isLoading: false });
    render(<TestProviders><NotificationBell /></TestProviders>);
    const badge = screen.getByTestId('notification-bell-badge');
    expect(badge).toHaveTextContent('5');
  });

  it('shows 9+ when more than 9 unread', () => {
    (useUnreadCount as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { count: 12 } });
    (useNotifications as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { items: [] }, isLoading: false });
    render(<TestProviders><NotificationBell /></TestProviders>);
    expect(screen.getByTestId('notification-bell-badge')).toHaveTextContent('9+');
  });

  it('opens dropdown with notifications on click', () => {
    (useUnreadCount as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { count: 1 } });
    (useNotifications as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      data: {
        items: [
          { id: 1, type: 'order_confirmed', title: 'Bestellung bestätigt', body: 'Deine Bestellung #5', link: '/orders/5', icon: 'check_circle', readAt: null, createdAt: new Date().toISOString() },
        ],
        page: 1, limit: 20,
      },
      isLoading: false,
    });
    render(<TestProviders><NotificationBell /></TestProviders>);
    const bell = screen.getByTestId('notification-bell');
    fireEvent.click(bell);
    expect(screen.getByTestId('notification-dropdown')).toBeInTheDocument();
    expect(screen.getByTestId('notification-1')).toBeInTheDocument();
  });

  it('shows empty state when no notifications', () => {
    (useUnreadCount as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { count: 0 } });
    (useNotifications as unknown as ReturnType<typeof vi.fn>).mockReturnValue({ data: { items: [] }, isLoading: false });
    render(<TestProviders><NotificationBell /></TestProviders>);
    fireEvent.click(screen.getByTestId('notification-bell'));
    expect(screen.getByTestId('notifications-empty')).toBeInTheDocument();
  });
});
