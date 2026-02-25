/**
 * POST /api/newsletter/subscribe - Subscribe email to newsletter.
 */
import type { Context } from "hono";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { newsletterSubscriber } from "../schema/store";
import type { Env } from "../env";

export async function postNewsletterSubscribe(c: Context<{ Bindings: Env }>) {
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: "Invalid JSON" }, 400);
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  if (!email || !email.includes("@")) {
    return c.json({ error: "Valid email required" }, 400);
  }

  const db = getDb(c.env.DATABASE_URL);

  const [existing] = await db
    .select()
    .from(newsletterSubscriber)
    .where(eq(newsletterSubscriber.email, email))
    .limit(1);

  if (!existing) {
    await db.insert(newsletterSubscriber).values({ email, createdAt: new Date() });
  }

  return c.json({ success: true, message: "Subscribed." });
}
