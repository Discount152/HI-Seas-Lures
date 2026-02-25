/**
 * Debug endpoints to verify DB connection and auth setup
 * GET /api/debug/db - returns current database, schema, and table list
 * GET /api/debug/auth - returns auth_user count (helps verify migration)
 */
import type { Context } from "hono";
import { neon } from "@neondatabase/serverless";

export async function debugDb(c: Context) {
  try {
    const sql = neon(c.env.DATABASE_URL);
    const dbInfoRows = await sql`SELECT current_database() as db, current_schema() as schema`;
    const tableRows =
      await sql`SELECT table_schema, table_name FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog', 'information_schema') ORDER BY table_schema, table_name`;

    const dbInfo = Array.isArray(dbInfoRows) ? dbInfoRows[0] : dbInfoRows;
    const tables = Array.isArray(tableRows)
      ? tableRows.map((r: Record<string, unknown>) => `${r.table_schema}.${r.table_name}`)
      : [];

    return c.json({
      connected: true,
      database: (dbInfo as Record<string, unknown>)?.db,
      schema: (dbInfo as Record<string, unknown>)?.schema,
      tables,
    });
  } catch (err) {
    return c.json(
      {
        connected: false,
        error: err instanceof Error ? err.message : String(err),
      },
      500
    );
  }
}

export async function debugAuth(c: Context) {
  try {
    const sqlClient = neon(c.env.DATABASE_URL);
    const rows = await sqlClient`SELECT COUNT(*)::int as n FROM auth_user`;
    const count = Array.isArray(rows) ? (rows[0] as { n: number })?.n : 0;
    return c.json({
      ok: true,
      auth_user_count: count,
      has_auth_secret: !!c.env.AUTH_SECRET,
    });
  } catch (err) {
    return c.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      },
      500
    );
  }
}

/**
 * Debug: check if a user exists and what password algorithm they use.
 * GET /api/debug/auth-check?email=user@example.com
 * Helps diagnose "Invalid email or password" - e.g. unsupported algorithm.
 */
export async function debugAuthCheck(c: Context) {
  const email = c.req.query("email")?.trim();
  if (!email) {
    return c.json({ error: "Missing email query param" }, 400);
  }
  try {
    const sqlClient = neon(c.env.DATABASE_URL);
    const rows = await sqlClient`
      SELECT id, email, is_active, SPLIT_PART(password, chr(36), 1) as algorithm
      FROM auth_user
      WHERE LOWER(email) = LOWER(${email})
      LIMIT 1
    `;
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) {
      return c.json({ found: false, hint: "No user with this email in auth_user" });
    }
    const r = row as { id: number; email: string; is_active: boolean; algorithm: string };
    const algorithm = r.algorithm ?? "unknown";
    return c.json({
      found: true,
      id: r.id,
      is_active: r.is_active,
      algorithm,
      hint:
        algorithm === "pbkdf2_sha256" || algorithm === "pbkdf2_sha1"
          ? "Algorithm supported. Check password is correct."
          : `Algorithm "${algorithm}" not supported. Use signup to create a new account.`,
    });
  } catch (err) {
    return c.json(
      { error: err instanceof Error ? err.message : String(err) },
      500
    );
  }
}
