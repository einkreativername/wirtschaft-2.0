import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DemoLoginButton } from '../DemoLoginButton';

vi.mock('@/lib/demo-mode', () => ({
  isDemoModeEnabled: true,
  DEMO_USER_EMAIL: 'demo@wirtschaft.local',
  isDemoUser: vi.fn(),
}));

vi.mock('@/lib/auth-context', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/lib/sentry', () => ({
  captureException: vi.fn(),
}));

import { useAuth } from '@/lib/auth-context';
const useAuthMock = useAuth as unknown as ReturnType<typeof vi.fn>;

function renderWithRouter(ui: React.ReactNode) {
  return render(<MemoryRouter initialEntries={['/signin']}>{ui}</MemoryRouter>);
}

describe('DemoLoginButton (W13-4)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthMock.mockReturnValue({
      refreshUser: vi.fn().mockResolvedValue(undefined),
      setOnboarded: vi.fn(),
    });
    global.fetch = vi.fn();
  });

  it('renders button with testId', () => {
    renderWithRouter(<DemoLoginButton />);
    expect(screen.getByTestId('demo-login-button')).toBeInTheDocument();
    expect(screen.getByText(/Demo-Mode starten/)).toBeInTheDocument();
  });

  it('shows hint text below button', () => {
    renderWithRouter(<DemoLoginButton />);
    expect(screen.getByTestId('demo-login-hint')).toBeInTheDocument();
  });

  it('stores token and navigates on successful demo login', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        accessToken: 'demo-token-123',
        user: {
          id: 1, email: 'demo@wirtschaft.local', firstName: 'Demo', lastName: 'Nutzer',
          role: 'CONSUMER', roles: ['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN'], onboarded: true,
        },
      }),
    });
    const refreshUser = vi.fn().mockResolvedValue(undefined);
    const setOnboarded = vi.fn();
    useAuthMock.mockReturnValue({ refreshUser, setOnboarded });

    renderWithRouter(<DemoLoginButton />);
    fireEvent.click(screen.getByTestId('demo-login-button'));

    await waitFor(() => {
      expect(refreshUser).toHaveBeenCalled();
    });
    expect(localStorage.getItem('wirtschaft-access-token')).toBe('demo-token-123');
  });

  it('shows error message on 404 (server not in demo mode)', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({ message: 'Demo-Mode is not enabled', code: 'NOT_FOUND' }),
    });
    renderWithRouter(<DemoLoginButton />);
    fireEvent.click(screen.getByTestId('demo-login-button'));

    await waitFor(() => {
      expect(screen.getByTestId('demo-login-error')).toBeInTheDocument();
    });
    expect(screen.getByTestId('demo-login-error')).toHaveTextContent(/Demo-Mode ist auf dem Server nicht aktiviert/);
  });

  it('shows network error on fetch failure', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(new TypeError('Failed to fetch'));
    renderWithRouter(<DemoLoginButton />);
    fireEvent.click(screen.getByTestId('demo-login-button'));

    await waitFor(() => {
      expect(screen.getByTestId('demo-login-error')).toBeInTheDocument();
    });
    expect(screen.getByTestId('demo-login-error')).toHaveTextContent(/Server nicht erreichbar/);
  });

  it('disables button while loading', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ ok: true, status: 200, json: async () => ({ accessToken: 't', user: { id: 1, email: 'demo@wirtschaft.local', firstName: 'Demo', lastName: 'Nutzer', role: 'CONSUMER', roles: ['CONSUMER'], onboarded: true } }) }), 50)),
    );
    renderWithRouter(<DemoLoginButton />);
    fireEvent.click(screen.getByTestId('demo-login-button'));
    // Button should be disabled mid-request
    expect(screen.getByTestId('demo-login-button')).toBeDisabled();
  });
});
