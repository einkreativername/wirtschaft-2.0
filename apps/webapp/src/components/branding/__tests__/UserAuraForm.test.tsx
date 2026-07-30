import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { UserAuraForm } from '../UserAuraForm.js';

const mockRequest = vi.fn();
const mockRefresh = vi.fn();

const mockUser: any = {
  id: 1,
  email: 'a@wirtschaft.local',
  firstName: 'A',
  lastName: 'B',
  role: 'CONSUMER',
  onboarded: true,
  dorflifeAuraEnabled: true,
  dorflifeAuraVisibility: 'OPT_IN',
  dorflifeEmployeeId: null,
};

vi.mock('../../../lib/auth-context.jsx', () => ({
  useAuth: () => ({
    user: mockUser,
    api: { request: mockRequest },
    refreshUser: mockRefresh,
    isLoading: false,
    isAuthenticated: true,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    setOnboarded: vi.fn(),
    setApiKey: vi.fn(),
  }),
}));

function renderForm() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <UserAuraForm />
    </QueryClientProvider>,
  );
}

describe('UserAuraForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser.dorflifeAuraEnabled = true;
    mockUser.dorflifeAuraVisibility = 'OPT_IN';
    mockUser.dorflifeEmployeeId = null;
    mockRequest.mockResolvedValue({ user: mockUser });
  });

  it('renders with default values', () => {
    renderForm();
    expect(screen.getByTestId('user-aura-form')).toBeInTheDocument();
    expect(screen.getByTestId('aura-enabled')).toBeChecked();
    expect(screen.getByTestId('aura-visibility-OPT_IN')).toBeChecked();
  });

  it('reflects PUBLIC visibility from user', () => {
    mockUser.dorflifeAuraVisibility = 'PUBLIC';
    renderForm();
    expect(screen.getByTestId('aura-visibility-PUBLIC')).toBeChecked();
  });

  it('disables visibility fieldset when aura is off', () => {
    mockUser.dorflifeAuraEnabled = false;
    renderForm();
    const radio = screen.getByTestId('aura-visibility-OPT_IN');
    const fieldset = radio.closest('fieldset');
    expect(fieldset).toBeDisabled();
  });

  it('submits PATCH /users/me with new settings', async () => {
    renderForm();
    fireEvent.click(screen.getByTestId('aura-visibility-PUBLIC'));
    fireEvent.click(screen.getByTestId('aura-save'));
    await waitFor(() => {
      expect(mockRequest).toHaveBeenCalledWith(
        '/users/me',
        expect.objectContaining({
          method: 'PATCH',
          body: expect.stringContaining('"dorflifeAuraVisibility":"PUBLIC"'),
        }),
      );
    });
  });

  it('shows success message after save', async () => {
    renderForm();
    fireEvent.click(screen.getByTestId('aura-save'));
    await waitFor(() => {
      expect(screen.getByTestId('aura-success')).toBeInTheDocument();
    });
  });
});
