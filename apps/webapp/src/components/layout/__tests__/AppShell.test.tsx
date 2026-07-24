import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppShell } from '../AppShell.js';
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
  document.documentElement.removeAttribute('data-brand');
});

describe('AppShell', () => {
  it('renders header with logo and theme toggles', () => {
    render(
      <TestProviders>
        <AppShell>
          <div>Test content</div>
        </AppShell>
      </TestProviders>,
    );
    expect(screen.getByTestId('app-header')).toBeInTheDocument();
    // Header + footer both show brand name
    expect(screen.getAllByText('WIRtschaft').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Test content')).toBeInTheDocument();
  });

  it('renders navigation links', () => {
    render(
      <TestProviders>
        <AppShell>
          <div />
        </AppShell>
      </TestProviders>,
    );
    // Header nav + footer product column both link "Entdecken"
    expect(screen.getAllByText('Entdecken').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Profil')).toBeInTheDocument();
    expect(screen.getByText('Anmelden')).toBeInTheDocument();
  });
});

