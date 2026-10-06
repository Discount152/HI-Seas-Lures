/**
 * Auth.js configuration - credentials provider, JWT strategy.
 * Supports customer login (storefront) and staff login (ticket or email/password at /bo).
 */
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

declare module "next-auth" {
  interface Session {
    apiToken?: string;
    is_member?: boolean;
    is_staff?: boolean;
    is_superuser?: boolean;
    customer_group?: { id: number; name: string; slug: string } | null;
  }
}

type SessionWithToken = import("next-auth").Session & {
  apiToken?: string;
  is_member?: boolean;
  is_staff?: boolean;
  is_superuser?: boolean;
  customer_group?: { id: number; name: string; slug: string } | null;
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  process.env.NEXT_PUBLIC_DJANGO_BASE_URL?.trim() ||
  "http://localhost:8787";

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  providers: [
    Credentials({
      id: "credentials",
      name: "Email and Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        ticket: { label: "Ticket", type: "text" },
        staffOnly: { label: "Staff Only", type: "text" },
      },
      async authorize(credentials) {
        const body: Record<string, unknown> = {};
        const staffOnly = credentials?.staffOnly === "true" || Boolean(credentials?.ticket);

        if (credentials?.ticket) {
          body.ticket = credentials.ticket;
        } else if (credentials?.email && credentials?.password) {
          body.email = credentials.email;
          body.password = credentials.password;
        } else {
          return null;
        }

        let res: Response;
        try {
          res = await fetch(`${API_URL}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
        } catch (fetchErr) {
          const msg = fetchErr instanceof Error ? fetchErr.message : "Network error";
          throw new Error(
            staffOnly
              ? `Cannot reach the API at ${API_URL}. Start it with: cd packages/api && pnpm dev. (${msg})`
              : "Cannot reach the server. Please try again."
          );
        }

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Invalid email or password");
        }

        const data = await res.json();
        if (!data.success || !data.user) return null;

        if (staffOnly && !data.user.is_staff) {
          throw new Error("Staff access required");
        }

        return {
          id: String(data.user.id),
          email: data.user.email,
          name: data.user.email,
          is_member: data.user.is_member,
          is_staff: data.user.is_staff,
          is_superuser: data.user.is_superuser,
          customer_group: data.user.customer_group,
          token: data.token,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.is_member = (user as { is_member?: boolean }).is_member;
        token.is_staff = (user as { is_staff?: boolean }).is_staff;
        token.is_superuser = (user as { is_superuser?: boolean }).is_superuser;
        token.customer_group = (user as { customer_group?: unknown }).customer_group;
        token.apiToken = (user as { token?: string }).token;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
      }
      const s = session as SessionWithToken;
      s.apiToken = token.apiToken as string | undefined;
      s.is_member = token.is_member as boolean;
      s.is_staff = token.is_staff as boolean;
      s.is_superuser = token.is_superuser as boolean;
      s.customer_group = token.customer_group as { id: number; name: string; slug: string } | null | undefined;
      return session;
    },
  },
  pages: {
    signIn: "/account/login",
  },
});
