/**
 * Backoffice permission helpers.
 * Loads permissions from auth tables (auth_user_groups, auth_group_permissions, auth_permission).
 * Superusers bypass all permission checks.
 */

/** All known backoffice permission codenames (app.codename). Used for superuser display and reference. */
export const ALL_BO_PERMISSIONS = [
  "bo.view_dashboard",
  "bo.view_orders",
  "bo.manage_orders",
  "bo.view_products",
  "bo.manage_products",
  "bo.view_inventory",
  "bo.manage_inventory",
  "bo.view_customers",
  "bo.manage_customers",
  "bo.view_discounts",
  "bo.manage_discounts",
  "bo.manage_settings",
  "bo.view_purchases",
  "bo.manage_purchases",
  "bo.view_payroll",
  "bo.manage_payroll",
  "bo.view_deductions",
  "bo.manage_deductions",
  "bo.view_bank_transactions",
  "bo.manage_bank_transactions",
  "bo.view_product_tags",
  "bo.manage_product_tags",
] as const;

import type { Context } from "hono";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "./auth";
import {
  authUser,
  authGroup,
  authUserGroups,
  authGroupPermissions,
  authPermission,
} from "../schema/auth";
import { contentType } from "../schema/bo";
import type { Env } from "../env";

export type StaffWithPermissions = {
  id: number;
  email: string;
  is_staff: boolean;
  is_superuser: boolean;
  permissions: string[];
  groups: string[];
};

/**
 * Load staff user permissions from DB.
 * Returns "bo.codename" for each permission in the bo app.
 * Superusers get empty array (they bypass checks).
 */
export async function getStaffPermissions(
  databaseUrl: string,
  userId: number
): Promise<{ permissions: string[]; groups: string[] }> {
  const db = getDb(databaseUrl);

  const [user] = await db
    .select({ isSuperuser: authUser.is_superuser })
    .from(authUser)
    .where(eq(authUser.id, userId))
    .limit(1);

  if (!user?.isSuperuser) {
    try {
      const perms = await db
        .selectDistinct({ codename: authPermission.codename, appLabel: contentType.appLabel })
        .from(authUserGroups)
        .innerJoin(authGroupPermissions, eq(authUserGroups.groupId, authGroupPermissions.groupId))
        .innerJoin(authPermission, eq(authGroupPermissions.permissionId, authPermission.id))
        .innerJoin(contentType, eq(authPermission.contentTypeId, contentType.id))
        .where(eq(authUserGroups.userId, userId));

      const groupRows = await db
        .select({ name: authGroup.name })
        .from(authUserGroups)
        .innerJoin(authGroup, eq(authUserGroups.groupId, authGroup.id))
        .where(eq(authUserGroups.userId, userId));

      const groups = groupRows.map((g) => g.name).filter(Boolean);
      const permissions = perms
        .filter((p) => p.appLabel)
        .map((p) => `${p.appLabel}.${p.codename}`);

      return { permissions, groups };
    } catch {
      /* auth tables may not exist */
      return { permissions: [], groups: [] };
    }
  }

  return { permissions: [], groups: [] };
}

/**
 * Get authenticated staff user with permissions loaded from DB.
 * Returns null if not authenticated or not staff.
 */
export async function getAuthenticatedStaffWithPermissions(
  c: Context<{ Bindings: Env }>
): Promise<StaffWithPermissions | null> {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return null;

  const db = getDb(c.env.DATABASE_URL);
  const [row] = await db
    .select({
      isSuperuser: authUser.is_superuser,
    })
    .from(authUser)
    .where(eq(authUser.id, user.id))
    .limit(1);

  if (!row) return null;

  const { permissions, groups } = await getStaffPermissions(c.env.DATABASE_URL, user.id);

  return {
    id: user.id,
    email: user.email,
    is_staff: true,
    is_superuser: row.isSuperuser ?? false,
    permissions,
    groups,
  };
}

/**
 * Require staff auth and optionally specific permissions.
 * Superusers bypass permission checks.
 * Returns the staff user if authorized, or sends 401/403 and returns null.
 */
export async function requireBoPermission(
  c: Context<{ Bindings: Env }>,
  ...requiredPerms: string[]
): Promise<StaffWithPermissions | null> {
  const staff = await getAuthenticatedStaffWithPermissions(c);
  if (!staff) {
    c.json({ error: "Authentication required" }, 401);
    return null;
  }

  if (staff.is_superuser) return staff;

  if (requiredPerms.length > 0) {
    const permSet = new Set(staff.permissions);
    const hasAll = requiredPerms.every((p) => permSet.has(p));
    if (!hasAll) {
      c.json(
        { detail: "insufficient_permissions", code: "insufficient_permissions" },
        403
      );
      return null;
    }
  }

  return staff;
}

const STORE_MANAGER_GROUP = "Store Manager";

/**
 * Require Superuser or Store Manager role.
 * Used for product deletion and mark-for-deletion actions.
 * Returns the staff user if authorized, or sends 401/403 and returns null.
 */
export async function requireSuperuserOrStoreManager(
  c: Context<{ Bindings: Env }>
): Promise<StaffWithPermissions | null> {
  const staff = await getAuthenticatedStaffWithPermissions(c);
  if (!staff) {
    c.json({ error: "Authentication required" }, 401);
    return null;
  }
  if (staff.is_superuser) return staff;
  if (staff.groups.includes(STORE_MANAGER_GROUP)) return staff;
  c.json(
    { detail: "insufficient_permissions", code: "insufficient_permissions" },
    403
  );
  return null;
}
