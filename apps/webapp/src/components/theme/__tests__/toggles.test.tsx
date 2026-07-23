import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeToggle } from '../ThemeToggle.js';
import { BrandToggle } from '../BrandToggle.js';
import { ThemeProvider } from '../ThemeProvider.js';

// Helper to wrap with ThemeProvider
function renderWithTheme(ui: React.ReactElement) {
  return render(<ThemeProvider>{ui}</ThemeProvider>);
}

// In-memory localStorage mock (jsdom doesn't always provide one in node 22+)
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

// next-themes requires a real matchMedia mock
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

describe('ThemeToggle', () => {
  it('renders with default theme = system', () => {
    renderWithTheme(<ThemeToggle />);
    const btn = screen.getByTestId('theme-toggle');
    expect(btn).toBeInTheDocument();
    expect(btn).toHaveAttribute('aria-label', expect.stringMatching(/System|Hell|Dunkel/));
  });

  it('cycles through light → dark → system', () => {
    renderWithTheme(<ThemeToggle />);
    const btn = screen.getByTestId('theme-toggle');

    // First click: system → light
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-label')).toMatch(/Hell/);

    // Second click: light → dark
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-label')).toMatch(/Dunkel/);

    // Third click: dark → system
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-label')).toMatch(/System/);
  });
});

describe('BrandToggle', () => {
  it('defaults to forest on first render', () => {
    render(<BrandToggle />);
    const btn = screen.getByTestId('brand-toggle');
    expect(btn.getAttribute('aria-label')).toMatch(/Forest/);
    expect(document.documentElement.getAttribute('data-brand')).toBe('forest');
  });

  it('toggles to emerald on click', () => {
    render(<BrandToggle />);
    const btn = screen.getByTestId('brand-toggle');

    fireEvent.click(btn);
    expect(document.documentElement.getAttribute('data-brand')).toBe('emerald');
    expect(btn.getAttribute('aria-label')).toMatch(/Emerald/);

    fireEvent.click(btn);
    expect(document.documentElement.getAttribute('data-brand')).toBe('forest');
  });

  it('persists choice in localStorage', () => {
    render(<BrandToggle />);
    const btn = screen.getByTestId('brand-toggle');

    fireEvent.click(btn);
    expect(localStorage.getItem('wirtschaft-brand')).toBe('emerald');
  });
});
