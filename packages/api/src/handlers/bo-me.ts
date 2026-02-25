/**
 * GET /bo/api/me - Return user + permissions + role.
 * When BO auth middleware has run, uses c.var.staff. Otherwise verifies JWT and loads permissions.
 * Superusers get role "Superuser" and the full permission list for display.
 */
import type { Context } from "hono";
import { jwtVerify } from "jose";
import { getStaffPermissions, ALL_BO_PERMISSIONS } from "../lib/bo-permissions";
import type { Env } from "../env";

const TOKEN_ISSUER = "hi-seas-lures";
const TOKEN_AUDIENCE = "hi-seas-lures-api";

type JwtPayload = {
  id?: number;
  sub?: string;
  email?: string;
  is_staff?: boolean;
  is_superuser?: boolean;
};

function roleAndPermissions(
  isSuperuser: boolean,
  permissions: string[],
  groups: string[]
): { role: string; permissions: string[] } {
  if (isSuperuser) {
    return { role: "Superuser", permissions: [...ALL_BO_PERMISSIONS] };
  }
  const role = groups.length > 0 ? groups[0] : "Staff";
  return { role, permissions };
}

export async function getBoMe(c: Context<{ Bindings: Env }>) {
  const ctx = c as Context<{ Bindings: Env }> & { var?: { staff?: { id: number; email: string; is_superuser: boolean; permissions: string[]; groups: string[] } } };
  if (ctx.var?.staff) {
    const staff = ctx.var.staff;
    const { role, permissions } = roleAndPermissions(staff.is_superuser, staff.permissions, staff.groups);
    return c.json({
      is_authenticated: true,
      is_staff: true,
      is_superuser: staff.is_superuser,
      can_emergency_admin: staff.is_superuser,
      email: staff.email,
      name: staff.email,
      permissions,
      groups: staff.groups,
      role,
    });
  }

  const env = c.env;
  const authHeader = c.req.header("Authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token || !env.AUTH_SECRET) {
    return c.json({ error: "Authentication required" }, 401);
  }

  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(env.AUTH_SECRET),
      { issuer: TOKEN_ISSUER, audience: TOKEN_AUDIENCE }
    );
    const user = payload as unknown as JwtPayload;
    const userId = user.id ?? parseInt(String(user.sub ?? "0"), 10);

    if (!user.is_staff) {
      return c.json(
        {
          is_authenticated: true,
          is_staff: false,
          is_superuser: false,
          email: user.email ?? "",
          name: user.email ?? "",
          permissions: [],
          groups: [],
        },
        403
      );
    }

    let permissions: string[] = [];
    let groups: string[] = [];
    if (env.DATABASE_URL && userId) {
      try {
        const loaded = await getStaffPermissions(env.DATABASE_URL, userId);
        permissions = loaded.permissions;
        groups = loaded.groups;
      } catch {
        /* auth tables may not exist; keep empty */
      }
    }

    const isSuperuser = user.is_superuser ?? false;
    const { role, permissions: displayPerms } = roleAndPermissions(isSuperuser, permissions, groups);

    return c.json({
      is_authenticated: true,
      is_staff: true,
      is_superuser: isSuperuser,
      can_emergency_admin: isSuperuser,
      email: user.email ?? "",
      name: user.email ?? "",
      permissions: displayPerms,
      groups,
      role,
    });
  } catch {
    return c.json({ error: "Authentication required" }, 401);
  }
}
