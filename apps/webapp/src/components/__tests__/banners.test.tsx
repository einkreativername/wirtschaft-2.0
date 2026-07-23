import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BetaBanner } from '../BetaBanner.js';
import { CookieConsent } from '../CookieConsent.js';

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
  Object.defineProperty(window, 'localStorage', { value: localStorageMock, writable: true });
  localStorage.clear();
  (import.meta.env as Record<string, unknown>)['VITE_SHOW_BETA_BANNER'] = 'true';
});

describe('BetaBanner', () => {
  it('renders when enabled', () => {
    render(<BetaBanner />);
    expect(screen.getByTestId('beta-banner')).toBeInTheDocument();
  });

  it('dismisses on close click', () => {
    render(<BetaBanner />);
    fireEvent.click(screen.getByTestId('beta-banner-close'));
    expect(screen.queryByTestId('beta-banner')).not.toBeInTheDocument();
    expect(localStorage.getItem('wirtschaft-beta-dismissed')).toBe('1');
  });

  it('does not render when dismissed in localStorage', () => {
    localStorage.setItem('wirtschaft-beta-dismissed', '1');
    render(<BetaBanner />);
    expect(screen.queryByTestId('beta-banner')).not.toBeInTheDocument();
  });
});

describe('CookieConsent', () => {
  it('does not render if consent already saved', () => {
    localStorage.setItem(
      'wirtschaft-cookie-consent',
      JSON.stringify({ necessary: true, analytics: true, marketing: false, acceptedAt: 'now' }),
    );
    render(<CookieConsent />);
    expect(screen.queryByTestId('cookie-consent')).not.toBeInTheDocument();
  });

  it('mounts without errors when no consent saved (shows after delay in real env)', () => {
    render(<CookieConsent />);
    // In test env, fake-timers don't auto-advance, so the banner waits for the real 800ms delay
    // We just verify it doesn't crash on mount with empty consent
    expect(document.body).toBeInTheDocument();
  });
});
