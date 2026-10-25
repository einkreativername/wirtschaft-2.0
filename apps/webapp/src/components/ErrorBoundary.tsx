import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from './ui/ErrorState';
import { captureException } from '@/lib/sentry';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Optional eigene Fallback-UI (z.B. inline statt page) */
  fallback?: (err: Error, reset: () => void) => ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * ErrorBoundary — fängt unerwartete Crashes im React-Tree ab.
 * W13-1: nutzt jetzt ErrorState-Component + Sentry-Reporting.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error('ErrorBoundary caught:', error, info);
    captureException(error, { source: 'ErrorBoundary', componentStack: info.componentStack });
  }

  reset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.reset);
      }
      return (
        <ErrorState
          icon="error_outline"
          title="Etwas ist schiefgelaufen"
          description="Ein unerwarteter Fehler ist aufgetreten. Bitte versuche es erneut."
          action={{ onClick: this.reset, label: 'Erneut versuchen' }}
          secondaryAction={{ to: '/', label: 'Zur Startseite' }}
          testId="error-boundary"
        >
          <pre
            data-testid="error-boundary-detail"
            className="text-xs bg-muted p-2 rounded overflow-auto max-h-32 text-left"
          >
            {this.state.error.message}
          </pre>
        </ErrorState>
      );
    }
    return this.props.children;
  }
}
