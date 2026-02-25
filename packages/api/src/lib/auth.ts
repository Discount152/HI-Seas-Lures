/**
 * Auth helper - get authenticated user from JWT.
 * When BO auth middleware has run, uses c.var.staff to avoid duplicate JWT verification.
 */
import type { Context } from "hono";
import { jwtVerify } from "jose";
import type { Env } from "../env";

const TOKEN_ISSUER = "hi-seas-lures";
const TOKEN_AUDIENCE = "hi-seas-lures-api";

export type AuthPayload = { id: number; email: string; sub?: string; is_staff?: boolean; is_superuser?: boolean };

export async function getAuthenticatedStaffUser(
  c: Context<{ Bindings: Env }>
): Promise<AuthPayload | null> {
  const ctx = c as Context<{ Bindings: Env }> & { var?: { staff?: { id: number; email: string; is_superuser: boolean } } };
  if (ctx.var?.staff) {
    return { id: ctx.var.staff.id, email: ctx.var.staff.email, is_staff: true, is_superuser: ctx.var.staff.is_superuser };
  }
  const user = await getAuthenticatedUser(c);
  if (!user || !(user as { is_staff?: boolean }).is_staff) return null;
  return user;
}

export async function getAuthenticatedUser(
  c: Context<{ Bindings: Env }>
): Promise<AuthPayload | null> {
  const env = c.env;
  const authHeader = c.req.header("Authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token || !env.AUTH_SECRET) return null;
  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(env.AUTH_SECRET),
      { issuer: TOKEN_ISSUER, audience: TOKEN_AUDIENCE }
    );
    return payload as unknown as AuthPayload;
  } catch {
    return null;
  }
}
