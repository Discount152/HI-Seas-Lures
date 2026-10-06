/**
 * Auth handlers - login, signup, me
 * Uses auth_user and store_profile tables in Neon
 */
import type { Context } from "hono";
import { eq, sql } from "drizzle-orm";
import { getDb } from "../db";
import { authUser, storeProfile, storeCustomerGroup } from "../schema/auth";
import { verifyPasswordHash } from "../lib/password";
import { SignJWT, jwtVerify } from "jose";
import type { Env } from "../env";

const TOKEN_ISSUER = "hi-seas-lures";
const TOKEN_AUDIENCE = "hi-seas-lures-api";

/** Default values for auth_user insert (NOT NULL columns without DB defaults). */
function authUserDefaults() {
  return {
    first_name: "",
    last_name: "",
    is_staff: false,
    is_active: true,
    is_superuser: false,
    date_joined: new Date(),
  };
}

/** Default values for store_profile insert (NOT NULL columns without DB defaults). */
function storeProfileValues(userId: number) {
  return {
    user_id: userId,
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
  };
}

export type AuthUserPayload = {
  id: number;
  email: string;
  is_member: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  customer_group?: { id: number; name: string; slug: string } | null;
};

function toAuthUserPayload(
  user: { id: number; email: string; is_staff: boolean; is_superuser: boolean },
  profile: { is_member: boolean | null; customer_group_id: number | null } | null,
  customerGroup: { id: number; name: string; slug: string } | null
): AuthUserPayload {
  return {
    id: user.id,
    email: user.email,
    is_member: profile?.is_member ?? false,
    is_staff: user.is_staff,
    is_superuser: user.is_superuser,
    customer_group: customerGroup
      ? { id: customerGroup.id, name: customerGroup.name, slug: customerGroup.slug }
      : null,
  };
}

const TICKET_AUDIENCE = "bo-login-ticket";

/** POST /api/auth/staff-ticket — create a short-lived JWT for cross-app SSO. */
export async function postStaffTicket(c: Context<{ Bindings: Env }>) {
  const env = c.env;
  if (!env.AUTH_SECRET) return c.json({ error: "Auth not configured" }, 500);

  const authHeader = c.req.header("Authorization");
  const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!bearer) return c.json({ error: "Authentication required" }, 401);

  let payload: { sub?: string; id?: number; email?: string; is_staff?: boolean; is_superuser?: boolean };
  try {
    const { payload: p } = await jwtVerify(
      bearer,
      new TextEncoder().encode(env.AUTH_SECRET),
      { issuer: TOKEN_ISSUER, audience: TOKEN_AUDIENCE }
    );
    payload = p as typeof payload;
  } catch {
    return c.json({ error: "Invalid token" }, 401);
  }

  if (!payload.is_staff) return c.json({ error: "Staff access required" }, 403);

  const ticket = await new SignJWT({
    sub: payload.sub ?? String(payload.id),
    email: payload.email,
    is_staff: payload.is_staff,
    is_superuser: payload.is_superuser,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(TOKEN_ISSUER)
    .setAudience(TICKET_AUDIENCE)
    .setExpirationTime("60s")
    .sign(new TextEncoder().encode(env.AUTH_SECRET));

  return c.json({ ticket });
}

/** POST /api/auth/login - verify credentials, return user (for Auth.js authorize) */
export async function postLogin(c: Context<{ Bindings: Env }>) {
  const env = c.env;
  if (!env.AUTH_SECRET) {
    return c.json({ error: "Auth not configured" }, 500);
  }
  let body: { email?: string; password?: string; ticket?: string };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid request body" }, 400);
  }

  if (body.ticket) {
    return handleTicketLogin(c, body.ticket, env);
  }

  const email = (body.email ?? "").trim();
  const password = body.password ?? "";
  if (!email || !password) {
    return c.json({ error: "Email and password are required" }, 400);
  }

  const db = getDb(env.DATABASE_URL);
  const [user] = await db
    .select()
    .from(authUser)
    .where(sql`LOWER(${authUser.email}) = LOWER(${email})`)
    .limit(1);

  if (!user || !user.is_active) {
    return c.json({ error: "Invalid email or password" }, 401);
  }

  const valid = await verifyPasswordHash(password, user.password);
  if (!valid) {
    return c.json({ error: "Invalid email or password" }, 401);
  }

  const [profile] = await db
    .select()
    .from(storeProfile)
    .where(eq(storeProfile.user_id, user.id))
    .limit(1);

  let customerGroup: { id: number; name: string; slug: string } | null = null;
  if (profile?.customer_group_id) {
    const [cg] = await db
      .select()
      .from(storeCustomerGroup)
      .where(eq(storeCustomerGroup.id, profile.customer_group_id))
      .limit(1);
    if (cg) customerGroup = { id: cg.id, name: cg.name, slug: cg.slug };
  }

  const payload = toAuthUserPayload(
    { ...user, is_staff: user.is_staff ?? false, is_superuser: user.is_superuser ?? false },
    profile,
    customerGroup
  );

  const token = await new SignJWT({ ...payload, sub: String(user.id) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(TOKEN_ISSUER)
    .setAudience(TOKEN_AUDIENCE)
    .setExpirationTime("30d")
    .sign(new TextEncoder().encode(env.AUTH_SECRET));

  return c.json({
    success: true,
    user: payload,
    token,
  });
}

async function handleTicketLogin(c: Context<{ Bindings: Env }>, ticket: string, env: Env) {
  let ticketPayload: { sub?: string; email?: string; is_staff?: boolean; is_superuser?: boolean };
  try {
    const { payload } = await jwtVerify(
      ticket,
      new TextEncoder().encode(env.AUTH_SECRET),
      { issuer: TOKEN_ISSUER, audience: TICKET_AUDIENCE }
    );
    ticketPayload = payload as typeof ticketPayload;
  } catch {
    return c.json({ error: "Invalid or expired ticket" }, 401);
  }

  if (!ticketPayload.is_staff) return c.json({ error: "Staff access required" }, 403);

  const userId = parseInt(ticketPayload.sub as string, 10);
  if (!userId) return c.json({ error: "Invalid ticket" }, 401);

  const db = getDb(env.DATABASE_URL);
  const [user] = await db.select().from(authUser).where(eq(authUser.id, userId)).limit(1);
  if (!user || !user.is_active || !user.is_staff) {
    return c.json({ error: "Invalid ticket" }, 401);
  }

  const [profile] = await db
    .select()
    .from(storeProfile)
    .where(eq(storeProfile.user_id, user.id))
    .limit(1);

  let customerGroup: { id: number; name: string; slug: string } | null = null;
  if (profile?.customer_group_id) {
    const [cg] = await db
      .select()
      .from(storeCustomerGroup)
      .where(eq(storeCustomerGroup.id, profile.customer_group_id))
      .limit(1);
    if (cg) customerGroup = { id: cg.id, name: cg.name, slug: cg.slug };
  }

  const userPayload = toAuthUserPayload(
    { ...user, is_staff: user.is_staff ?? false, is_superuser: user.is_superuser ?? false },
    profile,
    customerGroup
  );

  const token = await new SignJWT({ ...userPayload, sub: String(user.id) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(TOKEN_ISSUER)
    .setAudience(TOKEN_AUDIENCE)
    .setExpirationTime("30d")
    .sign(new TextEncoder().encode(env.AUTH_SECRET));

  return c.json({ success: true, user: userPayload, token });
}

/** POST /api/auth/signup - create user and profile */
export async function postSignup(c: Context<{ Bindings: Env }>) {
  const env = c.env;
  if (!env.AUTH_SECRET) {
    return c.json({ error: "Auth not configured" }, 500);
  }
  let body: { email?: string; password?: string; password_confirm?: string };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid request body" }, 400);
  }
  const email = (body.email ?? "").trim();
  const password = body.password ?? "";
  const passwordConfirm = body.password_confirm ?? "";

  if (!email || !email.includes("@")) {
    return c.json({ error: "A valid email address is required" }, 400);
  }
  if (!password) return c.json({ error: "Password is required" }, 400);
  if (password !== passwordConfirm) {
    return c.json({ error: "Passwords do not match" }, 400);
  }
  if (password.length < 8) {
    return c.json({ error: "Password must be at least 8 characters" }, 400);
  }

  try {
    const db = getDb(env.DATABASE_URL);
    const [existing] = await db
      .select({ id: authUser.id })
      .from(authUser)
      .where(sql`LOWER(${authUser.email}) = LOWER(${email})`)
      .limit(1);

    if (existing) {
      // Orphaned user from failed signup (auth_user exists but no store_profile)?
      const [profile] = await db
        .select({ id: storeProfile.id })
        .from(storeProfile)
        .where(eq(storeProfile.user_id, existing.id))
        .limit(1);
      if (!profile) {
        // Create missing profile and update password; complete signup
        const encoder = new TextEncoder();
        const salt = crypto.getRandomValues(new Uint8Array(12));
        const keyMaterial = await crypto.subtle.importKey(
          "raw",
          encoder.encode(password),
          "PBKDF2",
          false,
          ["deriveBits"]
        );
        const derived = await crypto.subtle.deriveBits(
          { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
          keyMaterial,
          256
        );
        const hashB64 = btoa(String.fromCharCode(...new Uint8Array(derived)));
        const saltB64 = btoa(String.fromCharCode(...salt));
        const passwordHash = `pbkdf2_sha256$600000$${saltB64}$${hashB64}`;
        await db.update(authUser).set({ password: passwordHash }).where(eq(authUser.id, existing.id));
        await db.insert(storeProfile).values(storeProfileValues(existing.id));
        const payload: AuthUserPayload = {
          id: existing.id,
          email,
          is_member: false,
          is_staff: false,
          is_superuser: false,
          customer_group: null,
        };
        const token = await new SignJWT({ ...payload, sub: String(existing.id) })
          .setProtectedHeader({ alg: "HS256" })
          .setIssuer(TOKEN_ISSUER)
          .setAudience(TOKEN_AUDIENCE)
          .setExpirationTime("30d")
          .sign(new TextEncoder().encode(env.AUTH_SECRET));
        return c.json({ success: true, user: payload, token });
      }
      return c.json({ error: "An account with this email already exists" }, 400);
    }

    // Hash password with PBKDF2
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: 600000,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  const hashB64 = btoa(String.fromCharCode(...new Uint8Array(derived)));
  const saltB64 = btoa(String.fromCharCode(...salt));
  const passwordHash = `pbkdf2_sha256$600000$${saltB64}$${hashB64}`;

    const [inserted] = await db
      .insert(authUser)
      .values({
        username: email,
        email,
        password: passwordHash,
        ...authUserDefaults(),
      })
      .returning({ id: authUser.id });

  if (!inserted) {
    return c.json({ error: "Failed to create user" }, 500);
  }

    await db.insert(storeProfile).values(storeProfileValues(inserted.id));

  const payload: AuthUserPayload = {
    id: inserted.id,
    email,
    is_member: false,
    is_staff: false,
    is_superuser: false,
    customer_group: null,
  };

  const token = await new SignJWT({ ...payload, sub: String(inserted.id) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(TOKEN_ISSUER)
    .setAudience(TOKEN_AUDIENCE)
    .setExpirationTime("30d")
    .sign(new TextEncoder().encode(env.AUTH_SECRET));

    return c.json({
      success: true,
      user: payload,
      token,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const pgDetail = (err as { detail?: string })?.detail ?? "";
    console.error("[signup] error:", message, pgDetail);
    return c.json(
      { error: "Signup failed", detail: message || pgDetail },
      500
    );
  }
}

/** GET /api/auth/me - verify JWT, return user */
export async function getMe(c: Context<{ Bindings: Env }>) {
  const env = c.env;
  const authHeader = c.req.header("Authorization");
  const token =
    authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token || !env.AUTH_SECRET) {
    return c.json({ is_authenticated: false, user: null });
  }

  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(env.AUTH_SECRET),
      {
        issuer: TOKEN_ISSUER,
        audience: TOKEN_AUDIENCE,
      }
    );
    const user = payload as unknown as AuthUserPayload & { sub?: string };
    return c.json({
      is_authenticated: true,
      user: {
        id: user.id,
        email: user.email,
        is_member: user.is_member,
        is_staff: user.is_staff,
        is_superuser: user.is_superuser,
        customer_group: user.customer_group ?? null,
      },
    });
  } catch {
    return c.json({ is_authenticated: false, user: null });
  }
}

/** POST /api/auth/logout - no-op (session is client-side); returns success for compatibility */
export async function postLogout(c: Context) {
  return c.json({ success: true });
}
