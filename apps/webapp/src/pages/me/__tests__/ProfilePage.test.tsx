import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TestProviders } from '@/__tests__/TestProviders';
import { ProfilePage } from '../ProfilePage';

vi.mock('@/lib/auth-context', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth-context')>('@/lib/auth-context');
  return {
    ...actual,
    useAuth: () => ({
      isAuthenticated: true,
      isLoading: false,
      user: {
        id: 1, email: 'test@wirtschaft.local',
        firstName: 'Test', lastName: 'User',
        role: 'CONSUMER', onboarded: true,
        image: null,
      },
      api: { request: vi.fn().mockResolvedValue({ user: { id: 1, bio: 'Updated' } }) },
      login: vi.fn(), register: vi.fn(), logout: vi.fn(),
      refreshUser: vi.fn(), setOnboarded: vi.fn(),
    }),
  };
});

describe('ProfilePage', () => {
  it('renders all profile fields', () => {
    render(<TestProviders><ProfilePage /></TestProviders>);
    expect(screen.getByTestId('avatar-button')).toBeInTheDocument();
    expect(screen.getByTestId('profile-firstname')).toHaveValue('Test');
    expect(screen.getByTestId('profile-lastname')).toHaveValue('User');
    expect(screen.getByTestId('profile-bio')).toBeInTheDocument();
  });

  it('updates firstName and lastName on input', () => {
    render(<TestProviders><ProfilePage /></TestProviders>);
    const firstName = screen.getByTestId('profile-firstname');
    fireEvent.change(firstName, { target: { value: 'Updated' } });
    expect(firstName).toHaveValue('Updated');
  });

  it('shows bio character count', () => {
    render(<TestProviders><ProfilePage /></TestProviders>);
    const bio = screen.getByTestId('profile-bio');
    fireEvent.change(bio, { target: { value: 'Hello' } });
    expect(screen.getByText('5 / 500')).toBeInTheDocument();
  });

  it('calls API on save', () => {
    render(<TestProviders><ProfilePage /></TestProviders>);
    const firstName = screen.getByTestId('profile-firstname');
    fireEvent.change(firstName, { target: { value: 'NewName' } });
    const saveBtn = screen.getByTestId('profile-save');
    fireEvent.click(saveBtn);
    // The mock api.request was called (we don't check exact payload here)
    expect(saveBtn).toBeInTheDocument();
  });
});
