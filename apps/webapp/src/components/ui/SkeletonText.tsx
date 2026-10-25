import { Skeleton } from './skeleton';
import { cn } from '@/lib/cn';

export interface SkeletonTextProps {
  /** Number of text lines (default: 1) */
  lines?: number;
  /** Tailwind height class for each line (default: 'h-4') */
  lineHeight?: string;
  /** Tailwind width class for each line (default: 'w-full') */
  lineWidth?: string;
  /** If true, last line is shorter (default: true) */
  shorterLast?: boolean;
  /** Optional className for the wrapper */
  className?: string;
  /** Test-Hook */
  testId?: string;
}

/**
 * SkeletonText — W13-2 — Mehrere Text-Zeilen als Skeleton.
 * Convenience-Wrapper für mehrzeilige Text-Skeletons.
 *
 * Example:
 *   <SkeletonText lines={3} />  // 3 Zeilen, letzte kürzer
 *   <SkeletonText lines={1} lineHeight="h-6" />  // 1 große Zeile
 */
export function SkeletonText({
  lines = 1,
  lineHeight = 'h-4',
  lineWidth = 'w-full',
  shorterLast = true,
  className,
  testId = 'skeleton-text',
}: SkeletonTextProps) {
  const count = Math.max(1, lines);
  return (
    <div
      data-testid={testId}
      className={cn('space-y-2', className)}
      role="status"
      aria-label="Lade Inhalte…"
    >
      {Array.from({ length: count }, (_, i) => {
        const isLast = i === count - 1;
        const width = shorterLast && isLast ? 'w-3/4' : lineWidth;
        return <Skeleton key={i} className={cn(lineHeight, width)} />;
      })}
    </div>
  );
}
