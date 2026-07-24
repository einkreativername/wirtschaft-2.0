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
  // isLoading is already resolved by the enclosing AuthGuard before this ever
  // renders, so there is no separate loading state to handle here.
  const { user } = useAuth();

  if (!user || user.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
