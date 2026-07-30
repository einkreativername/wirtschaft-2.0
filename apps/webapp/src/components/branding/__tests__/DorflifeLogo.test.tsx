import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DorflifeLogo, DorflifeMark, DorflifeHero } from '../DorflifeLogo.js';

beforeEach(() => {
  // reset html data-brand between tests
  document.documentElement.removeAttribute('data-brand');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('DorflifeLogo', () => {
  it('renders mark + wordmark by default (variant=full)', () => {
    render(<DorflifeLogo />);
    expect(screen.getByTestId('dorflife-mark')).toBeInTheDocument();
    expect(screen.getByTestId('dorflife-wordmark')).toBeInTheDocument();
  });

  it('renders only mark when variant=mark', () => {
    render(<DorflifeLogo variant="mark" />);
    expect(screen.getByTestId('dorflife-mark')).toBeInTheDocument();
    expect(screen.queryByTestId('dorflife-wordmark')).not.toBeInTheDocument();
  });

  it('renders only wordmark when variant=wordmark', () => {
    render(<DorflifeLogo variant="wordmark" />);
    expect(screen.getByTestId('dorflife-wordmark')).toBeInTheDocument();
    expect(screen.queryByTestId('dorflife-mark')).not.toBeInTheDocument();
  });

  it('respects size prop', () => {
    render(<DorflifeLogo size={64} />);
    const svg = screen.getByTestId('dorflife-mark');
    expect(svg).toHaveAttribute('width', '64');
    expect(svg).toHaveAttribute('height', '64');
  });

  it('has accessible aria-label', () => {
    render(<DorflifeLogo />);
    expect(screen.getByLabelText('Digital Dorflife Mark')).toBeInTheDocument();
  });
});

describe('DorflifeMark', () => {
  it('renders the mark with default size', () => {
    render(<DorflifeMark />);
    expect(screen.getByTestId('dorflife-mark')).toBeInTheDocument();
  });

  it('respects size prop', () => {
    render(<DorflifeMark size={48} />);
    const svg = screen.getByTestId('dorflife-mark');
    expect(svg).toHaveAttribute('width', '48');
  });
});

describe('DorflifeHero', () => {
  it('renders mark + wordmark + tagline + 4 architecture badges', () => {
    render(<DorflifeHero />);
    const heroEl = screen.getByTestId('dorflife-hero');
    expect(heroEl).toBeInTheDocument();
    expect(screen.getByTestId('dorflife-mark')).toBeInTheDocument();
    expect(screen.getByTestId('dorflife-wordmark')).toBeInTheDocument();
    // Hero has 4 architecture-style tags
    expect(heroEl.textContent).toContain('Edge-First');
    expect(heroEl.textContent).toContain('Myzel-Netzwerk');
    expect(heroEl.textContent).toContain('Souverän');
    expect(heroEl.textContent).toContain('Offline-Fest');
    // Tagline + sub-headline
    expect(heroEl.textContent).toContain('krisenfeste Regionen');
    expect(heroEl.textContent).toContain('48 Stunden offline');
  });
});
