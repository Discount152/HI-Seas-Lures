"use client";

import { usePermissions } from "@/bo/hooks/usePermissions";

type PermissionGuardProps = {
  permission?: string;
  permissions?: string[];
  requireAll?: boolean;
  fallback?: React.ReactNode;
  children: React.ReactNode;
};

/**
 * Component that conditionally renders children based on user permissions.
 * 
 * @param permission - Single permission string to check
 * @param permissions - Array of permissions to check (requires ANY if requireAll=false, ALL if requireAll=true)
 * @param requireAll - If true, requires ALL permissions. If false, requires ANY permission.
 * @param fallback - Optional fallback UI to show when permission is denied
 * @param children - Content to render if permission check passes
 */
export function PermissionGuard({
  permission,
  permissions,
  requireAll = false,
  fallback = null,
  children,
}: PermissionGuardProps) {
  const { can, canAny, canAll } = usePermissions();

  let hasPermission = false;

  if (permission) {
    hasPermission = can(permission);
  } else if (permissions && permissions.length > 0) {
    hasPermission = requireAll ? canAll(permissions) : canAny(permissions);
  } else {
    // No permission specified, allow access
    hasPermission = true;
  }

  if (!hasPermission) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
