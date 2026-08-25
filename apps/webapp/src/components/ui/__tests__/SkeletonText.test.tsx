import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SkeletonText } from '../SkeletonText';

describe('SkeletonText (W13-2)', () => {
  it('renders default 1 line', () => {
    render(<SkeletonText testId="sk" />);
    const el = screen.getByTestId('sk');
    expect(el).toBeInTheDocument();
    expect(el).toHaveAttribute('role', 'status');
  });

  it('renders N lines when lines prop > 1', () => {
    const { container } = render(<SkeletonText lines={4} testId="sk" />);
    const skeletons = container.querySelectorAll('.animate-pulse');
    expect(skeletons).toHaveLength(4);
  });

  it('uses custom lineHeight', () => {
    const { container } = render(<SkeletonText lines={1} lineHeight="h-6" testId="sk" />);
    const sk = container.querySelector('.animate-pulse');
    expect(sk?.className).toContain('h-6');
  });

  it('uses custom lineWidth when shorterLast=false', () => {
    const { container } = render(<SkeletonText lines={1} lineWidth="w-1/2" shorterLast={false} testId="sk" />);
    const sk = container.querySelector('.animate-pulse');
    expect(sk?.className).toContain('w-1/2');
  });

  it('last line is 3/4 width by default', () => {
    const { container } = render(<SkeletonText lines={3} testId="sk" />);
    const skeletons = container.querySelectorAll('.animate-pulse');
    expect(skeletons[0]?.className).toContain('w-full');
    expect(skeletons[2]?.className).toContain('w-3/4');
  });

  it('last line uses lineWidth when shorterLast=false', () => {
    const { container } = render(<SkeletonText lines={3} shorterLast={false} testId="sk" />);
    const skeletons = container.querySelectorAll('.animate-pulse');
    expect(skeletons[2]?.className).toContain('w-full');
  });

  it('handles lines=0 (renders 1 line minimum)', () => {
    const { container } = render(<SkeletonText lines={0} testId="sk" />);
    const skeletons = container.querySelectorAll('.animate-pulse');
    expect(skeletons.length).toBeGreaterThanOrEqual(1);
  });

  it('has aria-label for screen readers', () => {
    render(<SkeletonText testId="sk" />);
    expect(screen.getByLabelText(/Lade/)).toBeInTheDocument();
  });
});
