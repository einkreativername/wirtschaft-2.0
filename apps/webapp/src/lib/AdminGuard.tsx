import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from './auth-context.js';
import { AuthGuard } from './AuthGuard.js';

/**
 * AdminGuard — AuthGuard + ADMIN role check.
 */
export function AdminGuard({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <AdminRoleCheck>{children}</AdminRoleCheck>
    </AuthGuard>
  );
}

function AdminRoleCheck({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="container flex items-center justify-center min-h-[calc(100vh-4rem)]">
        <p className="text-muted-foreground">Lädt...</p>
      </div>
    );
  }

  if (!user || user.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
