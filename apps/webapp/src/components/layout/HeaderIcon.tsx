/**
 * HeaderIcon (W12-14)
 * Generische Icon-Button-Komponente mit optionalem Counter-Badge.
 * Pattern identisch zu NotificationBell — rot, 9+ cap, top-right.
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';

interface HeaderIconProps {
  to: string;
  icon: ReactNode;
  count?: number;
  label: string;
  className?: string;
  testId?: string;
}

export function HeaderIcon({ to, icon, count, label, className, testId }: HeaderIconProps) {
  const c = count ?? 0;
  return (
    <Link
      to={to}
      aria-label={c > 0 ? `${label} (${c})` : label}
      data-testid={testId}
      className={cn(
        'relative p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors',
        className,
      )}
    >
      {icon}
      {c > 0 && (
        <span
          data-testid={testId ? `${testId}-badge` : undefined}
          className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] rounded-full h-4 min-w-4 px-1 flex items-center justify-center font-bold"
        >
          {c > 9 ? '9+' : c}
        </span>
      )}
    </Link>
  );
}
