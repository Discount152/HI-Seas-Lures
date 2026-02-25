/**
 * Backoffice audit log - paginated list.
 * Superusers see all; other staff see only their own entries.
 */
import type { Context } from "hono";
import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "../db";
import { getAuthenticatedStaffUser } from "../lib/auth";
import { auditLog } from "../schema/bo";
import { authUser } from "../schema/auth";
import type { Env } from "../env";

function displayName(row: { firstName?: string | null; lastName?: string | null; username?: string | null }): string {
  const first = (row.firstName ?? "").trim();
  const last = (row.lastName ?? "").trim();
  const full = [first, last].filter(Boolean).join(" ");
  if (full) return full;
  return (row.username ?? "").trim();
}

export async function getBoAuditLog(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedStaffUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const url = new URL(c.req.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get("page_size") ?? "50", 10) || 50));
  const action = url.searchParams.get("action")?.trim() || null;
  const targetType = url.searchParams.get("target_type")?.trim() || null;
  const userIdFilter = url.searchParams.get("user_id")?.trim() || null;

  const db = getDb(c.env.DATABASE_URL);
  const offset = (page - 1) * pageSize;

  const [currentUserRow] = await db
    .select({ isSuperuser: authUser.is_superuser })
    .from(authUser)
    .where(eq(authUser.id, user.id))
    .limit(1);
  const isSuperuser = currentUserRow?.isSuperuser ?? false;

  const conditions = [];
  if (action) conditions.push(eq(auditLog.action, action));
  if (targetType) conditions.push(eq(auditLog.targetType, targetType));
  if (!isSuperuser) {
    conditions.push(eq(auditLog.userId, user.id));
  } else if (userIdFilter) {
    const uid = parseInt(userIdFilter, 10);
    if (!Number.isNaN(uid)) conditions.push(eq(auditLog.userId, uid));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(auditLog)
    .where(whereClause ?? sql`1=1`);

  const totalCount = countRow?.count ?? 0;
  const numPages = Math.ceil(totalCount / pageSize);

  const rows = await db
    .select({
      id: auditLog.id,
      userId: auditLog.userId,
      action: auditLog.action,
      targetType: auditLog.targetType,
      targetId: auditLog.targetId,
      detail: auditLog.detail,
      ipAddress: auditLog.ipAddress,
      createdAt: auditLog.createdAt,
      userEmail: authUser.email,
      userFirstName: authUser.first_name,
      userLastName: authUser.last_name,
      userUsername: authUser.username,
    })
    .from(auditLog)
    .leftJoin(authUser, eq(auditLog.userId, authUser.id))
    .where(whereClause ?? sql`1=1`)
    .orderBy(desc(auditLog.createdAt))
    .limit(pageSize)
    .offset(offset);

  const results = rows.map((r) => ({
    id: r.id,
    user: r.userId
      ? {
          id: r.userId,
          email: r.userEmail ?? "",
          name: displayName({
            firstName: r.userFirstName,
            lastName: r.userLastName,
            username: r.userUsername,
          }),
        }
      : null,
    action: r.action,
    target_type: r.targetType ?? "",
    target_id: r.targetId ?? "",
    detail: r.detail ?? "{}",
    ip_address: r.ipAddress ?? null,
    created_at: r.createdAt?.toISOString() ?? null,
  }));

  return c.json({
    results,
    count: totalCount,
    page,
    page_size: pageSize,
    num_pages: numPages,
    has_next: page < numPages,
    has_previous: page > 1,
    next: page < numPages ? page + 1 : null,
    previous: page > 1 ? page - 1 : null,
  });
}
