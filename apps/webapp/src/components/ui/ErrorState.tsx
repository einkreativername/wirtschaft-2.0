import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from './button';
import { cn } from '@/lib/cn';

export interface ErrorStateProps {
  /** Optional Material-Symbol-Name (z.B. "error", "wifi_off", "search_off") */
  icon?: string;
  /** Heading (groß, fett) */
  title: string;
  /** Description (kleiner, muted) */
  description?: string;
  /** Optional CTA — wenn `to` gesetzt ist, wird ein Link gerendert, sonst Button */
  action?: {
    label: string;
    to?: string;
    onClick?: () => void;
  };
  /** Optional secondary action (z.B. "Zur Startseite" zusätzlich zu "Erneut versuchen") */
  secondaryAction?: {
    label: string;
    to?: string;
    onClick?: () => void;
  };
  /** Layout-Variante */
  variant?: 'page' | 'inline';
  /** Test-Hook */
  testId?: string;
  /** Eigene Children unter dem Default-Content (z.B. Error-Details) */
  children?: ReactNode;
}

/**
 * ErrorState — W13-1 — Generische Error-UI-Komponente.
 *
 * Patterns:
 * - <ErrorState title="404" description="Seite nicht gefunden" action={{ to: '/', label: 'Home' }} />
 * - <ErrorState title="Verbindung fehlgeschlagen" action={{ onClick: retry, label: 'Erneut versuchen' }} />
 */
export function ErrorState({
  icon = 'error_outline',
  title,
  description,
  action,
  secondaryAction,
  variant = 'page',
  testId = 'error-state',
  children,
}: ErrorStateProps) {
  const isPage = variant === 'page';

  return (
    <div
      role="alert"
      data-testid={testId}
      className={cn(
        'flex flex-col items-center text-center',
        isPage ? 'min-h-[60vh] justify-center py-16' : 'py-8',
      )}
    >
      <span
        className={cn(
          'material-symbols-outlined text-muted-foreground/60',
          isPage ? 'text-7xl mb-6' : 'text-5xl mb-3',
        )}
        aria-hidden="true"
      >
        {icon}
      </span>

      <h1
        className={cn(
          'font-semibold tracking-tight',
          isPage ? 'text-2xl md:text-3xl mb-2' : 'text-lg mb-1',
        )}
      >
        {title}
      </h1>

      {description && (
        <p
          className={cn(
            'text-muted-foreground max-w-md',
            isPage ? 'text-base mb-6' : 'text-sm mb-4',
          )}
        >
          {description}
        </p>
      )}

      {(action || secondaryAction) && (
        <div className="flex flex-col sm:flex-row gap-2 mt-2">
          {action &&
            (action.to ? (
              <Button asChild>
                <Link to={action.to}>{action.label}</Link>
              </Button>
            ) : (
              <Button onClick={action.onClick}>{action.label}</Button>
            ))}
          {secondaryAction &&
            (secondaryAction.to ? (
              <Button asChild variant="outline">
                <Link to={secondaryAction.to}>{secondaryAction.label}</Link>
              </Button>
            ) : (
              <Button onClick={secondaryAction.onClick} variant="outline">
                {secondaryAction.label}
              </Button>
            ))}
        </div>
      )}

      {children && <div className="mt-4 w-full max-w-md">{children}</div>}
    </div>
  );
}
