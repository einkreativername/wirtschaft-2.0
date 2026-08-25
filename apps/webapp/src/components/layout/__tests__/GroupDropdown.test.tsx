import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GroupDropdown } from '../GroupDropdown';

vi.mock('@/lib/auth-context', () => ({
  useAuth: vi.fn(),
  hasRole: vi.fn(),
}));

vi.mock('@/lib/groups', () => ({
  useMyGroups: vi.fn(),
}));

import { useAuth, hasRole } from '@/lib/auth-context';
import { useMyGroups } from '@/lib/groups';

const useAuthMock = useAuth as unknown as ReturnType<typeof vi.fn>;
const hasRoleMock = hasRole as unknown as ReturnType<typeof vi.fn>;
const useMyGroupsMock = useMyGroups as unknown as ReturnType<typeof vi.fn>;

function renderWithRouter(ui: React.ReactNode, initialEntries: Array<string> = ['/']) {
  return render(<MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>);
}

function setupAuth(roles: string[]) {
  useAuthMock.mockReturnValue({
    user: {
      id: 1,
      email: 'producer@wirtschaft.local',
      firstName: 'Test',
      lastName: 'User',
      role: roles[0] ?? 'CONSUMER',
      roles,
      onboarded: true,
    },
    isAuthenticated: true,
  });
  // hasRole returns true if the user has the requested role
  hasRoleMock.mockImplementation((_u, role) => roles.includes(role));
}

describe('GroupDropdown (W12-14)', () => {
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

  it('returns null when user is not PRODUCER and not ADMIN', () => {
    setupAuth(['CONSUMER']);
    useMyGroupsMock.mockReturnValue({ data: { groups: [] }, isLoading: false });
    const { container } = renderWithRouter(<GroupDropdown />);
    expect(container.firstChild).toBeNull();
  });

  it('returns null when user is PRODUCER with zero groups', () => {
    setupAuth(['PRODUCER']);
    useMyGroupsMock.mockReturnValue({ data: { groups: [] }, isLoading: false });
    const { container } = renderWithRouter(<GroupDropdown />);
    expect(container.firstChild).toBeNull();
  });

  it('shows loading state when isLoading=true', () => {
    setupAuth(['PRODUCER']);
    useMyGroupsMock.mockReturnValue({ data: undefined, isLoading: true });
    renderWithRouter(<GroupDropdown />);
    expect(screen.getByTestId('nav-group-loading')).toBeInTheDocument();
  });

  it('shows single group name in trigger when user has exactly 1 group', () => {
    setupAuth(['PRODUCER']);
    useMyGroupsMock.mockReturnValue({
      data: {
        groups: [{ id: 42, name: 'Hof Sonnenwiese', type: 'FARM', subcategory: null, isVerified: true, roleInGroup: 'OWNER' }],
      },
      isLoading: false,
    });
    renderWithRouter(<GroupDropdown />);
    const trigger = screen.getByTestId('nav-group');
    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveTextContent('Hof Sonnenwiese');
    expect(trigger).not.toHaveTextContent('Meine Gruppen');
  });

  it('shows count in trigger when user has multiple groups', () => {
    setupAuth(['PRODUCER']);
    useMyGroupsMock.mockReturnValue({
      data: {
        groups: [
          { id: 1, name: 'Hof A', type: 'FARM', subcategory: null, isVerified: true, roleInGroup: 'OWNER' },
          { id: 2, name: 'Hof B', type: 'FARM', subcategory: null, isVerified: false, roleInGroup: 'STAFF' },
          { id: 3, name: 'Hof C', type: 'FARM', subcategory: null, isVerified: false, roleInGroup: 'MEMBER' },
        ],
      },
      isLoading: false,
    });
    renderWithRouter(<GroupDropdown />);
    const trigger = screen.getByTestId('nav-group');
    expect(trigger).toHaveTextContent('Meine Gruppen (3)');
  });

  it('opens single-group menu with 6 sub-routes + public-profil', () => {
    setupAuth(['PRODUCER']);
    useMyGroupsMock.mockReturnValue({
      data: {
        groups: [{ id: 42, name: 'Hof Sonnenwiese', type: 'FARM', subcategory: null, isVerified: true, roleInGroup: 'OWNER' }],
      },
      isLoading: false,
    });
    renderWithRouter(<GroupDropdown />);
    fireEvent.click(screen.getByTestId('nav-group'));
    const menu = screen.getByTestId('nav-group-menu');
    expect(menu).toBeInTheDocument();

    // Public profile + 6 sub-routes
    const expected = ['Public-Profil', 'Dashboard', 'Produkte', 'Mitglieder', 'Pickup-Locations', 'Bestellungen', 'Einstellungen'];
    for (const label of expected) {
      expect(screen.getByRole('menuitem', { name: new RegExp(label) })).toBeInTheDocument();
    }
    // Active group header
    expect(screen.getByText('Aktive Gruppe')).toBeInTheDocument();
    // "Hof Sonnenwiese" appears in both trigger and menu header — at least one match
    expect(screen.getAllByText('Hof Sonnenwiese').length).toBeGreaterThanOrEqual(1);
  });

  it('opens multi-group menu with group selector', () => {
    setupAuth(['PRODUCER']);
    useMyGroupsMock.mockReturnValue({
      data: {
        groups: [
          { id: 1, name: 'Hof A', type: 'FARM', subcategory: null, isVerified: true, roleInGroup: 'OWNER' },
          { id: 2, name: 'Hof B', type: 'FARM', subcategory: null, isVerified: false, roleInGroup: 'STAFF' },
        ],
      },
      isLoading: false,
    });
    renderWithRouter(<GroupDropdown />);
    fireEvent.click(screen.getByTestId('nav-group'));

    // Group selector visible
    const selector = screen.getByTestId('nav-group-selector') as HTMLSelectElement;
    expect(selector).toBeInTheDocument();
    expect(selector.tagName).toBe('SELECT');
    // Both groups in selector
    const options = selector.querySelectorAll('option');
    expect(options).toHaveLength(2);
    expect(options[0]).toHaveTextContent('Hof A');
    expect(options[0]).toHaveTextContent('✓'); // isVerified=true
  });

  it('renders for ADMIN role even without PRODUCER', () => {
    setupAuth(['ADMIN']);
    useMyGroupsMock.mockReturnValue({
      data: {
        groups: [{ id: 99, name: 'Admin Test Group', type: 'FARM', subcategory: null, isVerified: false, roleInGroup: 'OWNER' }],
      },
      isLoading: false,
    });
    renderWithRouter(<GroupDropdown />);
    expect(screen.getByTestId('nav-group')).toBeInTheDocument();
  });
});
