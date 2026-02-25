/**
 * Backoffice staff management.
 * GET /bo/api/staff — list staff (superuser only), includes groups from auth_user_groups
 * POST /bo/api/staff/invite — create staff user and optionally assign role
 * PATCH /bo/api/staff/:id — update staff (name, active, superuser, role/group)
 * POST /bo/api/staff/change-password — 501 (not yet implemented)
 */
import type { Context } from "hono";
import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { hashPassword } from "../lib/password";
import { authUser, authGroup, authUserGroups, storeProfile } from "../schema/auth";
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

  const userIds = rows.map((r) => r.id);
  const groupMap = new Map<number, string[]>();
  if (userIds.length > 0) {
    const groupRows = await db
      .select({ userId: authUserGroups.userId, name: authGroup.name })
      .from(authUserGroups)
      .innerJoin(authGroup, eq(authUserGroups.groupId, authGroup.id))
      .where(inArray(authUserGroups.userId, userIds));
    for (const g of groupRows) {
      const list = groupMap.get(g.userId) ?? [];
      list.push(g.name);
      groupMap.set(g.userId, list);
    }
  }

  const results = rows.map((r) => ({
    id: r.id,
    email: r.email,
    username: r.username,
    first_name: r.first_name ?? "",
    last_name: r.last_name ?? "",
    is_active: r.is_active ?? true,
    is_superuser: r.is_superuser ?? false,
    groups: groupMap.get(r.id) ?? [],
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

  let body: { email?: string; first_name?: string; last_name?: string; password?: string; group?: string };
  try {
    body = (await c.req.json()) as typeof body;
  } catch {
    return c.json({ detail: "Invalid JSON" }, 400);
  }
  const email = (body.email ?? "").trim().toLowerCase();
  const firstName = (body.first_name ?? "").trim();
  const lastName = (body.last_name ?? "").trim();
  const password = body.password ?? "";
  const groupName = (body.group ?? "").trim() || null;

  if (!email) return c.json({ detail: "Email is required" }, 400);
  if (!password) return c.json({ detail: "Temporary password is required" }, 400);
  if (password.length < 8) return c.json({ detail: "Password must be at least 8 characters" }, 400);

  const [existing] = await db.select({ id: authUser.id }).from(authUser).where(eq(authUser.email, email)).limit(1);
  if (existing) return c.json({ detail: "An account with this email already exists" }, 400);

  const passwordHash = await hashPassword(password);
  const [inserted] = await db
    .insert(authUser)
    .values({
      username: email,
      email,
      first_name: firstName,
      last_name: lastName,
      password: passwordHash,
      is_staff: true,
      is_active: true,
      is_superuser: false,
      date_joined: new Date(),
    })
    .returning({ id: authUser.id });

  if (!inserted) return c.json({ detail: "Failed to create user" }, 500);

  await db.insert(storeProfile).values({
    user_id: inserted.id,
    phone: "",
    shipping_name: "",
    shipping_street: "",
    shipping_city: "",
    shipping_state: "",
    shipping_postcode: "",
    shipping_country: "",
    stripe_customer_id: "",
    is_member: false,
    preferred_currency: "EUR",
  });

  if (groupName && PREDEFINED_GROUPS.includes(groupName)) {
    const [groupRow] = await db.select({ id: authGroup.id }).from(authGroup).where(eq(authGroup.name, groupName)).limit(1);
    if (groupRow) {
      await db.execute(
        sql`INSERT INTO auth_user_groups (user_id, group_id) VALUES (${inserted.id}, ${groupRow.id})`
      );
    }
  }

  return c.json({ id: inserted.id, email }, 201);
}

export async function patchBoStaff(c: Context<{ Bindings: Env }>) {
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

  const idStr = c.req.param("id");
  const id = parseInt(idStr, 10);
  if (Number.isNaN(id)) return c.json({ detail: "Invalid staff id" }, 400);

  let body: { first_name?: string; last_name?: string; is_active?: boolean; is_superuser?: boolean; group?: string; groups?: string[] };
  try {
    body = (await c.req.json()) as typeof body;
  } catch {
    return c.json({ detail: "Invalid JSON" }, 400);
  }

  const [target] = await db.select().from(authUser).where(and(eq(authUser.id, id), eq(authUser.is_staff, true))).limit(1);
  if (!target) return c.json({ detail: "Staff member not found" }, 404);

  const updates: Partial<{ first_name: string; last_name: string; is_active: boolean; is_superuser: boolean }> = {};
  if (body.first_name !== undefined) updates.first_name = String(body.first_name).trim();
  if (body.last_name !== undefined) updates.last_name = String(body.last_name).trim();
  if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);
  if (body.is_superuser !== undefined) updates.is_superuser = Boolean(body.is_superuser);

  if (Object.keys(updates).length > 0) {
    await db.update(authUser).set(updates).where(eq(authUser.id, id));
  }

  const groupNames: string[] = body.groups ?? (body.group !== undefined ? (body.group ? [body.group] : []) : []);
  if (groupNames.length > 0 && groupNames.some((n) => !PREDEFINED_GROUPS.includes(n))) {
    return c.json({ detail: "Invalid group name" }, 400);
  }

  if (body.group !== undefined || body.groups !== undefined) {
    await db.delete(authUserGroups).where(eq(authUserGroups.userId, id));
    const validNames = groupNames.filter((n) => PREDEFINED_GROUPS.includes(n));
    if (validNames.length > 0) {
      const groupRows = await db
        .select({ id: authGroup.id })
        .from(authGroup)
        .where(inArray(authGroup.name, validNames));
      for (const g of groupRows) {
        await db.execute(sql`INSERT INTO auth_user_groups (user_id, group_id) VALUES (${id}, ${g.id})`);
      }
    }
  }

  return c.json({ ok: true });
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
