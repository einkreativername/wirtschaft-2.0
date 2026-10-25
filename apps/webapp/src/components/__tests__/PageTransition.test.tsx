import type { ReactNode } from 'react';
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useReducedMotion } from 'motion/react';
import { PageTransition } from '../PageTransition';

vi.mock('motion/react', () => ({
  motion: {
    div: ({ children, initial }: { children: ReactNode; initial: unknown }) => (
      <div data-initial={JSON.stringify(initial)}>{children}</div>
    ),
  },
  useReducedMotion: vi.fn(),
}));

describe('PageTransition', () => {
  beforeEach(() => {
    vi.mocked(useReducedMotion).mockReturnValue(false);
  });

  it('uses the slide transition by default', () => {
    const { container } = render(<PageTransition routeKey="/">Seite</PageTransition>);
    expect(JSON.parse(container.firstElementChild?.getAttribute('data-initial') ?? '{}')).toEqual({ opacity: 0, y: 8 });
  });

  it('uses a cross-fade without vertical movement when reduced motion is preferred', () => {
    vi.mocked(useReducedMotion).mockReturnValue(true);
    const { container } = render(<PageTransition routeKey="/">Seite</PageTransition>);
    expect(JSON.parse(container.firstElementChild?.getAttribute('data-initial') ?? '{}')).toEqual({ opacity: 0, y: 0 });
  });
});
