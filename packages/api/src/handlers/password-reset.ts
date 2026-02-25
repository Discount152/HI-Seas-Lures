/**
 * POST /api/auth/password-reset - Request password reset email.
 * Stub: always returns success (no email sent) to prevent enumeration.
 */
import type { Context } from "hono";

export async function postPasswordReset(c: Context) {
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ error: "Invalid request body" }, 400);
  }

  const email = String(body.email ?? "").trim();
  if (!email || !email.includes("@")) {
    return c.json({ error: "A valid email address is required" }, 400);
  }

  // TODO: Wire to email service (Resend, SendGrid, etc.) when configured.
  // For now, always return success to prevent email enumeration.
  return c.json({
    success: true,
    message: "If an account exists, a reset email has been sent.",
  });
}
