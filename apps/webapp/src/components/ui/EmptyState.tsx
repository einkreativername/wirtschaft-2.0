import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from './button';
import { cn } from '@/lib/cn';

export interface EmptyStateAction {
  label: string;
  /** Wenn gesetzt, wird ein Link gerendert; sonst Button */
  to?: string;
  onClick?: () => void;
}

export interface EmptyStateProps {
  /** Material-Symbol-Name (z.B. "shopping_cart", "search_off", "favorite") */
  icon?: string;
  /** Heading (groß) */
  title: string;
  /** Description (kleiner, muted) — optional */
  description?: string;
  /** Optional primary CTA */
  action?: EmptyStateAction;
  /** Optional secondary CTA (z.B. "Hilfe") */
  secondaryAction?: EmptyStateAction;
  /** Layout-Variante — page = full-height zentriert, inline = kompakt */
  variant?: 'page' | 'inline';
  /** Test-Hook */
  testId?: string;
  /** Custom children (z.B. Suggestions, Onboarding-Hints) */
  children?: ReactNode;
}

/**
 * EmptyState — W13-3 — Generische Empty-UI-Komponente.
 *
 * Verwendung, wenn Daten 0 sind:
 *   <EmptyState
 *     icon="shopping_cart"
 *     title="Dein Warenkorb ist leer"
 *     description="Entdecke regionale Produkte in deiner Nähe"
 *     action={{ label: 'Jetzt entdecken', to: '/discover' }}
 *   />
 */
export function EmptyState({
  icon = 'inbox',
  title,
  description,
  action,
  secondaryAction,
  variant = 'inline',
  testId = 'empty-state',
  children,
}: EmptyStateProps) {
  const isPage = variant === 'page';

  return (
    <div
      data-testid={testId}
      role="status"
      className={cn(
        'flex flex-col items-center text-center',
        isPage ? 'min-h-[60vh] justify-center py-16' : 'py-12',
      )}
    >
      <span
        className={cn(
          'material-symbols-outlined text-muted-foreground/40',
          isPage ? 'text-7xl mb-6' : 'text-5xl mb-3',
        )}
        aria-hidden="true"
      >
        {icon}
      </span>

      <h2
        className={cn(
          'font-semibold tracking-tight',
          isPage ? 'text-2xl md:text-3xl mb-2' : 'text-lg mb-1',
        )}
      >
        {title}
      </h2>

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

      {children && <div className="mt-6 w-full max-w-md">{children}</div>}
    </div>
  );
}
