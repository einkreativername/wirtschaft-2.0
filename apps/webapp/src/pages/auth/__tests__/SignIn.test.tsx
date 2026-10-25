import { describe, it, expect, beforeEach, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { SignInPage } from '../SignIn.js';
import { TestProviders } from '../../../__tests__/TestProviders.js';
import { useAuth } from '@/lib/auth-context';
import { ApiError } from '@/lib/api';

vi.mock('@/lib/auth-context', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/auth-context')>()),
  useAuth: vi.fn(),
}));

vi.mock('@/components/auth/DemoLoginButton', () => ({ DemoLoginButton: () => null }));

const storage: Record<string, string> = {};
const localStorageMock = {
  getItem: (k: string) => storage[k] ?? null,
  setItem: (k: string, v: string) => {
    storage[k] = v;
  },
  removeItem: (k: string) => {
    delete storage[k];
  },
  clear: () => {
    Object.keys(storage).forEach((k) => delete storage[k]);
  },
  key: (i: number) => Object.keys(storage)[i] ?? null,
  get length() {
    return Object.keys(storage).length;
  },
};

beforeEach(() => {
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
  Object.defineProperty(window, 'localStorage', { value: localStorageMock, writable: true });
  localStorage.clear();
  vi.mocked(useAuth).mockReturnValue({ login: vi.fn() } as unknown as ReturnType<typeof useAuth>);
});

describe('SignInPage (A11y)', () => {
  it('renders without a11y violations', async () => {
    const { container } = render(
      <TestProviders>
        <SignInPage />
      </TestProviders>,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('has proper form labels', () => {
    render(
      <TestProviders>
        <SignInPage />
      </TestProviders>,
    );
    expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/passwort/i)).toBeInTheDocument();
  });

  it('announces login errors and associates them with the form fields', async () => {
    const login = vi.fn().mockRejectedValue(new ApiError('E-Mail oder Passwort falsch', 401, 'INVALID_CREDENTIALS'));
    vi.mocked(useAuth).mockReturnValue({ login } as unknown as ReturnType<typeof useAuth>);
    render(<TestProviders><SignInPage /></TestProviders>);

    fireEvent.change(screen.getByLabelText(/e-mail/i), { target: { value: 'audit@example.test' } });
    fireEvent.change(screen.getByLabelText(/passwort/i), { target: { value: 'Test1234!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Anmelden' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('E-Mail oder Passwort falsch');
    for (const input of [screen.getByLabelText(/e-mail/i), screen.getByLabelText(/passwort/i)]) {
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveAttribute('aria-describedby', 'signin-error');
    }
  });
});
