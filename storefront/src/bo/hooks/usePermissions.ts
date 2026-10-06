"use client";

import { useMe } from "@/bo/components/me-context";

/**
 * Hook that exposes permission-checking helpers derived from the /bo/api/me/ response.
 *
 * Usage:
 *   const { can, canAny, permissions, groups, isSuperuser } = usePermissions();
 *   if (can("bo.manage_orders")) { ... }
 */
export function usePermissions() {
  const me = useMe();
  const permSet = new Set(me.permissions ?? []);

  /** Returns true if the user holds the exact permission string (e.g. "bo.manage_orders"). */
  const can = (perm: string): boolean => {
    if (me.is_superuser) return true;
    return permSet.has(perm);
  };

  /** Returns true if the user holds ANY of the listed permissions. */
  const canAny = (perms: string[]): boolean => {
    if (me.is_superuser) return true;
    return perms.some((p) => permSet.has(p));
  };

  /** Returns true if the user holds ALL of the listed permissions. */
  const canAll = (perms: string[]): boolean => {
    if (me.is_superuser) return true;
    return perms.every((p) => permSet.has(p));
  };

  return {
    can,
    canAny,
    canAll,
    permissions: me.permissions ?? [],
    groups: me.groups ?? [],
    isSuperuser: me.is_superuser,
  };
}
