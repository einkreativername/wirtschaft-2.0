/**
 * StarRating — Sterne 1-5 als Buttons oder Read-Only.
 *
 * Material-Symbols: star (filled), star_outline (outline)
 */
import { useState } from 'react';
import { cn } from '@/lib/cn';

interface StarRatingProps {
  value?: number;
  onChange?: (rating: number) => void;
  size?: 'sm' | 'md' | 'lg';
  readOnly?: boolean;
  className?: string;
  'data-testid'?: string;
}

const SIZE_CLASSES = {
  sm: 'text-base',
  md: 'text-2xl',
  lg: 'text-4xl',
};

export function StarRating({
  value = 0,
  onChange,
  size = 'md',
  readOnly = false,
  className = '',
  'data-testid': testId,
}: StarRatingProps) {
  const [hover, setHover] = useState(0);
  const display = hover || value;

  return (
    <div
      className={cn('inline-flex gap-0.5', className)}
      role={readOnly ? 'img' : 'radiogroup'}
      aria-label={`${value} von 5 Sternen`}
      data-testid={testId}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= display;
        const isClickable = !readOnly && !!onChange;
        return (
          <button
            key={star}
            type="button"
            disabled={readOnly}
            onClick={() => isClickable && onChange(star)}
            onMouseEnter={() => !readOnly && setHover(star)}
            onMouseLeave={() => !readOnly && setHover(0)}
            className={cn(
              'transition-colors',
              isClickable && 'cursor-pointer hover:scale-110',
              readOnly && 'cursor-default',
              filled ? 'text-yellow-500' : 'text-gray-300',
              SIZE_CLASSES[size],
            )}
            aria-label={`${star} Sterne`}
            data-testid={isClickable ? `star-${star}` : undefined}
          >
            <span className="material-symbols-outlined">{filled ? 'star' : 'star_outline'}</span>
          </button>
        );
      })}
    </div>
  );
}
