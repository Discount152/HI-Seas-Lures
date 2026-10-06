/**
 * GET /api/profile/notifications - List user notifications (auth required).
 * PATCH /api/notifications/:id/read - Mark notification as read (auth required).
 */
import type { Context } from "hono";
import { eq, desc } from "drizzle-orm";
import { getDb } from "../db";
import { userNotification } from "../schema/store";
import { getAuthenticatedUser } from "../lib/auth";
import type { Env } from "../env";

export async function getProfileNotifications(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const userId = user.id ?? parseInt(user.sub ?? "0", 10);
  const db = getDb(c.env.DATABASE_URL);

  const rows = await db
    .select()
    .from(userNotification)
    .where(eq(userNotification.userId, userId))
    .orderBy(desc(userNotification.createdAt))
    .limit(50);

  const notifications = rows.map((n) => ({
    id: n.id,
    type: n.type,
    message: n.message ?? "",
    payload: n.payload ? (() => { try { return JSON.parse(n.payload!); } catch { return null; } })() : null,
    read_at: n.readAt?.toISOString() ?? null,
    created_at: n.createdAt?.toISOString() ?? null,
  }));

  return c.json({ notifications });
}

export async function patchNotificationRead(c: Context<{ Bindings: Env }>) {
  const user = await getAuthenticatedUser(c);
  if (!user) return c.json({ error: "Authentication required" }, 401);

  const notificationId = parseInt(c.req.param("id"), 10);
  if (isNaN(notificationId)) return c.json({ error: "Invalid notification ID" }, 400);

  const userId = user.id ?? parseInt(user.sub ?? "0", 10);
  const db = getDb(c.env.DATABASE_URL);

  const [n] = await db
    .select()
    .from(userNotification)
    .where(eq(userNotification.id, notificationId))
    .limit(1);

  if (!n) return c.json({ error: "Notification not found" }, 404);
  if (n.userId !== userId) return c.json({ error: "Forbidden" }, 403);

  await db
    .update(userNotification)
    .set({ readAt: new Date() })
    .where(eq(userNotification.id, notificationId));

  return c.json({ success: true });
}
