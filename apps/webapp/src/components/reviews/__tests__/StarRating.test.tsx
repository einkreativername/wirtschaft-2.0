import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TestProviders } from '@/__tests__/TestProviders';
import { StarRating } from '../StarRating';

function renderWith(ui: React.ReactNode) {
  return render(<TestProviders>{ui}</TestProviders>);
}

describe('StarRating', () => {
  it('renders 5 stars', () => {
    renderWith(<StarRating value={0} readOnly />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(5);
  });

  it('shows filled stars based on value', () => {
    renderWith(<StarRating value={3} readOnly />);
    // First 3 are filled, last 2 are outline
    const allStars = screen.getAllByRole('button');
    expect(allStars[0].querySelector('.material-symbols-outlined')?.textContent).toBe('star');
    expect(allStars[2].querySelector('.material-symbols-outlined')?.textContent).toBe('star');
    expect(allStars[3].querySelector('.material-symbols-outlined')?.textContent).toBe('star_outline');
    expect(allStars[4].querySelector('.material-symbols-outlined')?.textContent).toBe('star_outline');
  });

  it('calls onChange when star is clicked', () => {
    const onChange = vi.fn();
    renderWith(<StarRating value={0} onChange={onChange} />);
    const stars = screen.getAllByTestId(/^star-\d+$/);
    expect(stars).toHaveLength(5);
    fireEvent.click(stars[2]); // 3 stars
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('does not call onChange when readOnly', () => {
    const onChange = vi.fn();
    renderWith(<StarRating value={3} onChange={onChange} readOnly />);
    const allStars = screen.getAllByRole('button');
    fireEvent.click(allStars[2]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('hover changes the visual feedback', () => {
    renderWith(<StarRating value={0} onChange={() => {}} />);
    const star4 = screen.getByTestId('star-4');
    fireEvent.mouseEnter(star4);
    // After hover, first 4 should be filled
    const allStars = screen.getAllByRole('button');
    expect(allStars[0].querySelector('.material-symbols-outlined')?.textContent).toBe('star');
    expect(allStars[3].querySelector('.material-symbols-outlined')?.textContent).toBe('star');
    expect(allStars[4].querySelector('.material-symbols-outlined')?.textContent).toBe('star_outline');
    fireEvent.mouseLeave(star4);
  });
});
