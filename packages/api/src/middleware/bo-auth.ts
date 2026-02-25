/**
 * BO auth middleware - require staff JWT on all /bo/api/* routes except root.
 * Sets c.get("staff") with user + permissions for downstream handlers.
 */
import type { Context } from "hono";
import { getAuthenticatedStaffWithPermissions } from "../lib/bo-permissions";
import type { Env } from "../env";
type Staff = Awaited<ReturnType<typeof getAuthenticatedStaffWithPermissions>>;

declare module "hono" {
  interface ContextVariableMap {
    staff: NonNullable<Staff>;
  }
}

/** Paths that do not require auth (public) */
const PUBLIC_PATHS = new Set(["/", ""]);

export async function boAuthMiddleware(c: Context<{ Bindings: Env }>, next: () => Promise<void>) {
  const path = new URL(c.req.url).pathname.replace(/\/$/, "") || "/";
  const basePath = path.replace(/^.*\/bo\/api/, "") || "/";
  const isPublic = PUBLIC_PATHS.has(basePath) || basePath === "/";

  if (isPublic) {
    await next();
    return;
  }

  const staff = await getAuthenticatedStaffWithPermissions(c);
  if (!staff) {
    return c.json({ error: "Authentication required" }, 401);
  }

  c.set("staff", staff);
  await next();
}

/** Check if staff has any of the given permissions. Superusers always pass. */
export function hasBoPermission(staff: NonNullable<Staff>, ...perms: string[]): boolean {
  if (staff.is_superuser) return true;
  if (perms.length === 0) return true;
  const set = new Set(staff.permissions);
  return perms.some((p) => set.has(p));
}

/** Require permission(s). Returns null if authorized, or the 403 Response to return. */
export function requireBoPermission(
  c: Context<{ Bindings: Env }>,
  ...perms: string[]
): Response | null {
  const staff = c.get("staff");
  if (hasBoPermission(staff, ...perms)) return null;
  return c.json({ detail: "insufficient_permissions", code: "insufficient_permissions" }, 403);
}
