import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth, hasRole } from './auth-context.js';
import { AuthGuard } from './AuthGuard.js';

/**
 * RoleGuard — AuthGuard + allow-list of roles.
 * Welle 12 #W12-10: Multi-Role-aware via hasRole() — User mit roles=[MUNICIPAL,ADMIN]
 * wird akzeptiert, auch wenn primary role CONSUMER ist.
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
  if (!user || !roles.some((r) => hasRole(user, r))) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}
