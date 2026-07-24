import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from './auth-context.js';
import { AuthGuard } from './AuthGuard.js';

/**
 * RoleGuard — AuthGuard + allow-list of roles.
 */
export function RoleGuard({
  children,
  roles,
}: {
  children: ReactNode;
  roles: string[];
}) {
  return (
    <AuthGuard>
      <RoleCheck roles={roles}>{children}</RoleCheck>
    </AuthGuard>
  );
}

function RoleCheck({ children, roles }: { children: ReactNode; roles: string[] }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}
