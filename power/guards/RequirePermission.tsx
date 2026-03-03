'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { useAuth } from '@/providers/auth-provider';
import { hasAnyPermission, hasAnyRole, normalizeRoles } from '@/power/lib/authz';

type RequirePermissionProps = {
  children: ReactNode;
  permissions?: string[];
  roles?: string[];
};

export function RequirePermission({ children, permissions, roles }: RequirePermissionProps) {
  const { data } = useAuth();
  const user = data?.user;
  const userRoles = normalizeRoles(user?.roles);
  const userPermissions = user?.permissions ?? [];

  const allowed =
    hasAnyRole(userRoles, roles) &&
    hasAnyPermission(userPermissions, permissions);

  if (!allowed) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 text-center">
        <h2 className="text-xl font-semibold text-foreground">Access denied</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You do not have permission to view this page.
        </p>
        <Link
          href="/power/403"
          className="mt-4 inline-flex text-sm font-medium text-primary"
        >
          Open details
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
