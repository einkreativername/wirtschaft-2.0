import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MobileNav } from '../MobileNav';

vi.mock('@/lib/auth-context', () => ({
  useAuth: vi.fn(),
  hasRole: vi.fn(),
}));

vi.mock('@/lib/groups', () => ({
  useMyGroups: vi.fn(),
}));

vi.mock('@/lib/cart', () => ({
  useCart: vi.fn(),
}));

vi.mock('@/lib/messages', () => ({
  useThreads: vi.fn(),
}));

vi.mock('@/lib/favorites', () => ({
  useFavorites: vi.fn(),
}));

vi.mock('@/lib/orders', () => ({
  useOpenOrdersCount: vi.fn(),
}));

import { useAuth, hasRole } from '@/lib/auth-context';
import { useMyGroups } from '@/lib/groups';
import { useCart } from '@/lib/cart';
import { useThreads } from '@/lib/messages';
import { useFavorites } from '@/lib/favorites';
import { useOpenOrdersCount } from '@/lib/orders';

const useAuthMock = useAuth as unknown as ReturnType<typeof vi.fn>;
const hasRoleMock = hasRole as unknown as ReturnType<typeof vi.fn>;
const useMyGroupsMock = useMyGroups as unknown as ReturnType<typeof vi.fn>;
const useCartMock = useCart as unknown as ReturnType<typeof vi.fn>;
const useThreadsMock = useThreads as unknown as ReturnType<typeof vi.fn>;
const useFavoritesMock = useFavorites as unknown as ReturnType<typeof vi.fn>;
const useOpenOrdersCountMock = useOpenOrdersCount as unknown as ReturnType<typeof vi.fn>;

function renderWithRouter(ui: React.ReactNode) {
  return render(<MemoryRouter initialEntries={['/']}>{ui}</MemoryRouter>);
}

function setupUnauth() {
  useAuthMock.mockReturnValue({ user: null, isAuthenticated: false });
  hasRoleMock.mockReturnValue(false);
  useMyGroupsMock.mockReturnValue({ data: { groups: [] } });
  useCartMock.mockReturnValue({ data: { items: [] } });
  useThreadsMock.mockReturnValue({ data: { threads: [] } });
  useFavoritesMock.mockReturnValue({ data: { totalGroups: 0, totalProducts: 0 } });
  useOpenOrdersCountMock.mockReturnValue(0);
}

function setupConsumer() {
  useAuthMock.mockReturnValue({
    user: {
      id: 1, email: 'c@x.de', firstName: 'C', lastName: null, role: 'CONSUMER', roles: ['CONSUMER'], onboarded: true,
    },
    isAuthenticated: true,
  });
  hasRoleMock.mockImplementation((_u, role) => role === 'CONSUMER');
  useMyGroupsMock.mockReturnValue({ data: { groups: [] } });
}

describe('MobileNav (W12-14)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it('renders burger toggle with aria-label "Menü öffnen" when closed', () => {
    setupUnauth();
    renderWithRouter(<MobileNav />);
    const toggle = screen.getByTestId('mobile-nav-toggle');
    expect(toggle).toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-label', 'Menü öffnen');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens menu and shows main nav links when authenticated consumer', () => {
    setupConsumer();
    useCartMock.mockReturnValue({ data: { items: [] } });
    useThreadsMock.mockReturnValue({ data: { threads: [] } });
    useFavoritesMock.mockReturnValue({ data: { totalGroups: 0, totalProducts: 0 } });
    useOpenOrdersCountMock.mockReturnValue(0);
    renderWithRouter(<MobileNav />);
    fireEvent.click(screen.getByTestId('mobile-nav-toggle'));

    // Main nav
    expect(screen.getByText('Entdecken')).toBeInTheDocument();
    expect(screen.getByText('Suche')).toBeInTheDocument();
    expect(screen.getByText('Profil')).toBeInTheDocument();

    // "Ich" section (authenticated only)
    expect(screen.getByText('Warenkorb')).toBeInTheDocument();
    expect(screen.getByText('Favoriten')).toBeInTheDocument();
    expect(screen.getByText('Nachrichten')).toBeInTheDocument();
    expect(screen.getByText('Meine Bestellungen')).toBeInTheDocument();

    // No admin/region section for plain consumer
    expect(screen.queryByText(/^Admin$/)).not.toBeInTheDocument();
  });

  it('hides "Ich" section when not authenticated', () => {
    setupUnauth();
    renderWithRouter(<MobileNav />);
    fireEvent.click(screen.getByTestId('mobile-nav-toggle'));
    expect(screen.queryByText('Warenkorb')).not.toBeInTheDocument();
    expect(screen.queryByText('Favoriten')).not.toBeInTheDocument();
  });

  it('shows counts from hooks in "Ich" section', () => {
    setupConsumer();
    useCartMock.mockReturnValue({ data: { items: [{}, {}, {}] } }); // 3 items
    useThreadsMock.mockReturnValue({
      data: { threads: [{ unreadCount: 2 }, { unreadCount: 5 }] }, // 7 unread
    });
    useFavoritesMock.mockReturnValue({ data: { totalGroups: 2, totalProducts: 4 } }); // 6 total
    useOpenOrdersCountMock.mockReturnValue(12); // caps to 9+
    renderWithRouter(<MobileNav />);
    fireEvent.click(screen.getByTestId('mobile-nav-toggle'));

    // Cart count badge = 3
    expect(screen.getByTestId('mobile-nav-count--cart')).toHaveTextContent('3');
    // Messages count badge = 7
    expect(screen.getByTestId('mobile-nav-count--messages')).toHaveTextContent('7');
    // Favorites count badge = 6
    expect(screen.getByTestId('mobile-nav-count--favorites')).toHaveTextContent('6');
    // Orders count badge = 9+ (12 capped)
    expect(screen.getByTestId('mobile-nav-count--orders')).toHaveTextContent('9+');
  });

  it('does NOT show count badge when count is 0', () => {
    setupConsumer();
    useCartMock.mockReturnValue({ data: { items: [] } });
    useThreadsMock.mockReturnValue({ data: { threads: [] } });
    useFavoritesMock.mockReturnValue({ data: { totalGroups: 0, totalProducts: 0 } });
    useOpenOrdersCountMock.mockReturnValue(0);
    renderWithRouter(<MobileNav />);
    fireEvent.click(screen.getByTestId('mobile-nav-toggle'));
    expect(screen.queryByTestId('mobile-nav-count--cart')).not.toBeInTheDocument();
    expect(screen.queryByTestId('mobile-nav-count--messages')).not.toBeInTheDocument();
  });

  it('shows admin section for ADMIN user', () => {
    useAuthMock.mockReturnValue({
      user: { id: 1, email: 'a@x.de', firstName: 'A', lastName: null, role: 'ADMIN', roles: ['ADMIN'], onboarded: true },
      isAuthenticated: true,
    });
    hasRoleMock.mockImplementation((_u, role) => role === 'ADMIN');
    useMyGroupsMock.mockReturnValue({ data: { groups: [] } });
    useCartMock.mockReturnValue({ data: { items: [] } });
    useThreadsMock.mockReturnValue({ data: { threads: [] } });
    useFavoritesMock.mockReturnValue({ data: { totalGroups: 0, totalProducts: 0 } });
    useOpenOrdersCountMock.mockReturnValue(0);
    renderWithRouter(<MobileNav />);
    fireEvent.click(screen.getByTestId('mobile-nav-toggle'));
    expect(screen.getByText('Nutzer')).toBeInTheDocument();
    expect(screen.getByText('Audit-Log')).toBeInTheDocument();
  });

  it('shows region section for MUNICIPAL user', () => {
    useAuthMock.mockReturnValue({
      user: { id: 1, email: 'm@x.de', firstName: 'M', lastName: null, role: 'MUNICIPAL', roles: ['MUNICIPAL'], onboarded: true },
      isAuthenticated: true,
    });
    hasRoleMock.mockImplementation((_u, role) => role === 'MUNICIPAL');
    useMyGroupsMock.mockReturnValue({ data: { groups: [] } });
    useCartMock.mockReturnValue({ data: { items: [] } });
    useThreadsMock.mockReturnValue({ data: { threads: [] } });
    useFavoritesMock.mockReturnValue({ data: { totalGroups: 0, totalProducts: 0 } });
    useOpenOrdersCountMock.mockReturnValue(0);
    renderWithRouter(<MobileNav />);
    fireEvent.click(screen.getByTestId('mobile-nav-toggle'));
    // Both Municipal sub-routes
    const municipalItems = screen.getAllByText('Dashboard'); // Admin/Region/Muni all have "Dashboard"
    expect(municipalItems.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Edge-Nodes')).toBeInTheDocument();
  });

  it('shows producer groups section when user has groups', () => {
    useAuthMock.mockReturnValue({
      user: { id: 1, email: 'p@x.de', firstName: 'P', lastName: null, role: 'PRODUCER', roles: ['PRODUCER'], onboarded: true },
      isAuthenticated: true,
    });
    hasRoleMock.mockImplementation((_u, role) => role === 'PRODUCER');
    useMyGroupsMock.mockReturnValue({
      data: {
        groups: [
          { id: 1, name: 'Mein Hof', type: 'FARM', subcategory: null, isVerified: true, roleInGroup: 'OWNER' },
        ],
      },
    });
    useCartMock.mockReturnValue({ data: { items: [] } });
    useThreadsMock.mockReturnValue({ data: { threads: [] } });
    useFavoritesMock.mockReturnValue({ data: { totalGroups: 0, totalProducts: 0 } });
    useOpenOrdersCountMock.mockReturnValue(0);
    renderWithRouter(<MobileNav />);
    fireEvent.click(screen.getByTestId('mobile-nav-toggle'));
    expect(screen.getByText('Mein Hof')).toBeInTheDocument();
    expect(screen.getByText('Verifiziert')).toBeInTheDocument();
  });

  it('closes on backdrop click', () => {
    setupConsumer();
    useCartMock.mockReturnValue({ data: { items: [] } });
    useThreadsMock.mockReturnValue({ data: { threads: [] } });
    useFavoritesMock.mockReturnValue({ data: { totalGroups: 0, totalProducts: 0 } });
    useOpenOrdersCountMock.mockReturnValue(0);
    renderWithRouter(<MobileNav />);
    fireEvent.click(screen.getByTestId('mobile-nav-toggle'));
    expect(screen.getByTestId('mobile-nav-menu')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('mobile-nav-backdrop'));
    expect(screen.queryByTestId('mobile-nav-menu')).not.toBeInTheDocument();
  });

  it('closes on Escape key and restores focus to the toggle', () => {
    setupConsumer();
    useCartMock.mockReturnValue({ data: { items: [] } });
    useThreadsMock.mockReturnValue({ data: { threads: [] } });
    useFavoritesMock.mockReturnValue({ data: { totalGroups: 0, totalProducts: 0 } });
    useOpenOrdersCountMock.mockReturnValue(0);
    renderWithRouter(<MobileNav />);
    const toggle = screen.getByTestId('mobile-nav-toggle');
    fireEvent.click(toggle);
    expect(screen.getByTestId('mobile-nav-menu')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('mobile-nav-menu')).not.toBeInTheDocument();
    expect(toggle).toHaveFocus();
  });

  it('moves focus into the menu and traps Tab and Shift-Tab', () => {
    setupUnauth();
    renderWithRouter(<MobileNav />);
    fireEvent.click(screen.getByTestId('mobile-nav-toggle'));

    const items = screen.getAllByRole('menuitem');
    const first = items[0];
    const last = items[items.length - 1];
    expect(first).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Tab' });
    expect(first).toHaveFocus();
  });
});
