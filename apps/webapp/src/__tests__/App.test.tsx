import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { App } from '../App.js';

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
  document.documentElement.className = '';
  document.documentElement.removeAttribute('data-brand');
});

describe('wirtschaft-webapp smoke-test', () => {
  it('renders app shell with QueryClientProvider', () => {
    render(<App />);
    expect(screen.getByTestId('app-header')).toBeInTheDocument();
  });

  it('displays landing page hero', () => {
    render(<App />);
    expect(screen.getByTestId('marketing-landing')).toBeInTheDocument();
    expect(screen.getByTestId('landing-hero')).toBeInTheDocument();
  });

  it('has a skip-to-content link for keyboard users', () => {
    render(<App />);
    const skipLink = screen.getByText(/zum hauptinhalt springen/i);
    expect(skipLink).toBeInTheDocument();
    expect(skipLink).toHaveAttribute('href', '#main-content');
  });

  it('main element has id="main-content" for anchor jump', () => {
    render(<App />);
    const main = document.getElementById('main-content');
    expect(main).toBeInTheDocument();
  });
});

describe('App a11y (Landing)', () => {
  it('landing page has no a11y violations', async () => {
    const { container } = render(<App />);
    const results = await axe(container, {
      // Map and other third-party may have issues we don't control
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(results).toHaveNoViolations();
  });
});
