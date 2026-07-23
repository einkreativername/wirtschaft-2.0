import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { SignUpPage } from '../SignUp.js';
import { TestProviders } from '../../../__tests__/TestProviders.js';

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
});
