import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './auth-context.js';
import type { ReactNode } from 'react';

/**
 * AuthGuard — redirects to /signin if not authenticated.
 * Optionally enforces onboarded-state (redirects to /onboarding).
 */
interface AuthGuardProps {
  children: ReactNode;
  requireOnboarded?: boolean;
}

export function AuthGuard({ children, requireOnboarded = false }: AuthGuardProps) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="container flex items-center justify-center min-h-[calc(100vh-4rem)]">
        <p className="text-muted-foreground">Lädt...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/signin" state={{ from: location.pathname }} replace />;
  }

  if (requireOnboarded && user && !user.onboarded) {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}
