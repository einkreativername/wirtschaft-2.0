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

  it('opens menu and lists 3 brands (forest, emerald, dorflife)', () => {
    render(<BrandToggle />);
    const btn = screen.getByTestId('brand-toggle');

    // Initially closed
    expect(screen.queryByTestId('brand-menu')).not.toBeInTheDocument();

    // Open menu
    fireEvent.click(btn);
    const menu = screen.getByTestId('brand-menu');
    expect(menu).toBeInTheDocument();

    // 3 brand options visible
    expect(screen.getByTestId('brand-option-forest')).toBeInTheDocument();
    expect(screen.getByTestId('brand-option-emerald')).toBeInTheDocument();
    expect(screen.getByTestId('brand-option-dorflife')).toBeInTheDocument();
  });

  it('switches to dorflife when option is clicked', () => {
    render(<BrandToggle />);
    const btn = screen.getByTestId('brand-toggle');

    fireEvent.click(btn); // open menu
    fireEvent.click(screen.getByTestId('brand-option-dorflife'));

    expect(document.documentElement.getAttribute('data-brand')).toBe('dorflife');
    expect(btn.getAttribute('aria-label')).toMatch(/Digital Dorflife/);
  });

  it('persists choice in localStorage', () => {
    render(<BrandToggle />);
    const btn = screen.getByTestId('brand-toggle');

    fireEvent.click(btn);
    fireEvent.click(screen.getByTestId('brand-option-emerald'));

    expect(localStorage.getItem('wirtschaft-brand')).toBe('emerald');
  });

  it('closes menu on Escape key', () => {
    render(<BrandToggle />);
    const btn = screen.getByTestId('brand-toggle');

    fireEvent.click(btn);
    expect(screen.getByTestId('brand-menu')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('brand-menu')).not.toBeInTheDocument();
  });

  it('restores persisted brand on mount', () => {
    localStorage.setItem('wirtschaft-brand', 'dorflife');
    render(<BrandToggle />);
    const btn = screen.getByTestId('brand-toggle');
    expect(btn.getAttribute('aria-label')).toMatch(/Digital Dorflife/);
    expect(document.documentElement.getAttribute('data-brand')).toBe('dorflife');
  });
});
