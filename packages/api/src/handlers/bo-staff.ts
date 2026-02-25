/**
 * Backoffice staff management.
 * GET /bo/api/staff — list staff (superuser only)
 * POST /bo/api/staff/invite — 501 (not yet implemented)
 * PATCH /bo/api/staff/:id — 501 (not yet implemented)
 * POST /bo/api/staff/change-password — 501 (not yet implemented)
 */
import type { Context } from "hono";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { authUser } from "../schema/auth";
import type { Env } from "../env";

const PREDEFINED_GROUPS = [
  "Store Manager",
  "Customer Service Rep",
  "Warehouse Staff",
  "Marketing Editor",
  "Analytics Viewer",
];

export async function getBoStaffList(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const db = getDb(c.env.DATABASE_URL);
  const [currentUserRow] = await db
    .select({ isSuperuser: authUser.is_superuser })
    .from(authUser)
    .where(eq(authUser.id, user.id))
    .limit(1);
  if (!currentUserRow?.isSuperuser) {
    return c.json({ detail: "superuser_required", code: "superuser_required" }, 403);
  }

  const url = new URL(c.req.url);
  const q = url.searchParams.get("q")?.trim() || null;

  const baseWhere = eq(authUser.is_staff, true);
  const searchCond = q
    ? or(
        ilike(authUser.email, `%${q}%`),
        ilike(authUser.first_name, `%${q}%`),
        ilike(authUser.last_name, `%${q}%`)
      )
    : undefined;
  const whereClause = searchCond ? and(baseWhere, searchCond) : baseWhere;

  const rows = await db
    .select()
    .from(authUser)
    .where(whereClause)
    .orderBy(desc(authUser.date_joined));

  const results = rows.map((r) => ({
    id: r.id,
    email: r.email,
    username: r.username,
    first_name: r.first_name ?? "",
    last_name: r.last_name ?? "",
    is_active: r.is_active ?? true,
    is_superuser: r.is_superuser ?? false,
    groups: [] as string[],
    date_joined: r.date_joined?.toISOString() ?? null,
    last_login: r.last_login?.toISOString() ?? null,
  }));

  return c.json({
    results,
    count: results.length,
    available_groups: PREDEFINED_GROUPS,
  });
}

export async function postBoStaffInvite(c: Context<{ Bindings: Env }>) {
  return c.json(
    {
      detail: "Staff invite is not yet implemented.",
      code: "not_implemented",
    },
    501
  );
}

export async function patchBoStaff(c: Context<{ Bindings: Env }>) {
  return c.json(
    {
      detail: "Staff update is not yet implemented.",
      code: "not_implemented",
    },
    501
  );
}

export async function postBoStaffChangePassword(c: Context<{ Bindings: Env }>) {
  return c.json(
    {
      detail: "Change password is not yet implemented.",
      code: "not_implemented",
    },
    501
  );
}
