import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DemoModeBanner } from '../DemoModeBanner';

vi.mock('@/lib/auth-context', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/lib/demo-mode', () => ({
  isDemoUser: vi.fn(),
  DEMO_USER_EMAIL: 'demo@wirtschaft.local',
}));

import { useAuth } from '@/lib/auth-context';
import { isDemoUser } from '@/lib/demo-mode';

const useAuthMock = useAuth as unknown as ReturnType<typeof vi.fn>;
const isDemoUserMock = isDemoUser as unknown as ReturnType<typeof vi.fn>;

function renderWithRouter(ui: React.ReactNode) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('DemoModeBanner (W13-4)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it('renders nothing when not demo user', () => {
    useAuthMock.mockReturnValue({ user: { email: 'test@wirtschaft.local' } });
    isDemoUserMock.mockReturnValue(false);
    const { container } = renderWithRouter(<DemoModeBanner />);
    expect(container.firstChild).toBeNull();
  });

  it('renders nothing when user is null', () => {
    useAuthMock.mockReturnValue({ user: null });
    isDemoUserMock.mockReturnValue(false);
    const { container } = renderWithRouter(<DemoModeBanner />);
    expect(container.firstChild).toBeNull();
  });

  it('renders banner when user is demo user', () => {
    useAuthMock.mockReturnValue({ user: { email: 'demo@wirtschaft.local' } });
    isDemoUserMock.mockReturnValue(true);
    renderWithRouter(<DemoModeBanner />);
    const banner = screen.getByTestId('demo-mode-banner');
    expect(banner).toBeInTheDocument();
    expect(banner).toHaveAttribute('role', 'status');
    expect(banner).toHaveTextContent(/Demo-Mode aktiv/);
  });

  it('dismisses banner on close click', () => {
    useAuthMock.mockReturnValue({ user: { email: 'demo@wirtschaft.local' } });
    isDemoUserMock.mockReturnValue(true);
    renderWithRouter(<DemoModeBanner />);
    expect(screen.getByTestId('demo-mode-banner')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('demo-mode-banner-close'));
    expect(screen.queryByTestId('demo-mode-banner')).not.toBeInTheDocument();
    // Persisted in sessionStorage
    expect(sessionStorage.getItem('wirtschaft-demo-banner-dismissed')).toBe('1');
  });

  it('starts dismissed if sessionStorage says so', () => {
    sessionStorage.setItem('wirtschaft-demo-banner-dismissed', '1');
    useAuthMock.mockReturnValue({ user: { email: 'demo@wirtschaft.local' } });
    isDemoUserMock.mockReturnValue(true);
    const { container } = renderWithRouter(<DemoModeBanner />);
    expect(container.firstChild).toBeNull();
  });
});
