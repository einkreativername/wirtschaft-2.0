import { describe, it, expect, beforeEach, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { SignUpPage } from '../SignUp.js';
import { TestProviders } from '../../../__tests__/TestProviders.js';
import { useAuth } from '@/lib/auth-context';
import { ApiError } from '@/lib/api';

vi.mock('@/lib/auth-context', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/auth-context')>()),
  useAuth: vi.fn(),
}));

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
  vi.mocked(useAuth).mockReturnValue({ register: vi.fn() } as unknown as ReturnType<typeof useAuth>);
});

describe('SignUpPage (A11y)', () => {
  it('renders without a11y violations', async () => {
    const { container } = render(
      <TestProviders>
        <SignUpPage />
      </TestProviders>,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('has all required form fields', () => {
    render(
      <TestProviders>
        <SignUpPage />
      </TestProviders>,
    );
    expect(screen.getByLabelText(/vorname/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/passwort/i)).toBeInTheDocument();
  });

  it('announces registration errors and associates them with the form fields', async () => {
    const register = vi.fn().mockRejectedValue(new ApiError('E-Mail ist bereits registriert', 409, 'EMAIL_TAKEN'));
    vi.mocked(useAuth).mockReturnValue({ register } as unknown as ReturnType<typeof useAuth>);
    render(<TestProviders><SignUpPage /></TestProviders>);

    fireEvent.change(screen.getByLabelText(/vorname/i), { target: { value: 'Audit' } });
    fireEvent.change(screen.getByLabelText(/e-mail/i), { target: { value: 'audit@example.test' } });
    fireEvent.change(screen.getByLabelText(/passwort/i), { target: { value: 'Test1234!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Registrieren' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('E-Mail ist bereits registriert');
    for (const input of [screen.getByLabelText(/vorname/i), screen.getByLabelText(/e-mail/i), screen.getByLabelText(/passwort/i)]) {
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveAttribute('aria-describedby', 'signup-error');
    }
  });
});
