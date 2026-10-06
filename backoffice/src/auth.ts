/**
 * Auth.js configuration for backoffice.
 * Credentials provider calls Hono API login; session stores JWT for /bo/api/* calls.
 * Requires NEXT_PUBLIC_API_URL to be set (Workers API).
 */
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

declare module "next-auth" {
  interface Session {
    apiToken?: string;
    is_staff?: boolean;
    is_superuser?: boolean;
  }
}

type SessionWithToken = import("next-auth").Session & {
  apiToken?: string;
  is_staff?: boolean;
  is_superuser?: boolean;
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:8787";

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
      },
      async authorize(credentials) {
        const body: Record<string, unknown> = {};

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
          const msg =
            fetchErr instanceof Error ? fetchErr.message : "Network error";
          throw new Error(
            `Cannot reach the API at ${API_URL}. Start it with: cd packages/api && pnpm dev. (${msg})`
          );
        }
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Invalid email or password");
        }
        const data = await res.json();
        if (!data.success || !data.user) return null;
        if (!data.user.is_staff) {
          throw new Error("Staff access required");
        }
        return {
          id: String(data.user.id),
          email: data.user.email,
          name: data.user.email,
          is_staff: data.user.is_staff,
          is_superuser: data.user.is_superuser,
          token: data.token,
        };
      },
    }),
  ],
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  cookies: {
    sessionToken: {
      options: {
        maxAge: 30 * 24 * 60 * 60, // 30 days — persistent so refresh keeps user logged in
      },
    },
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.is_staff = (user as { is_staff?: boolean }).is_staff;
        token.is_superuser = (user as { is_superuser?: boolean }).is_superuser;
        token.apiToken = (user as { token?: string }).token;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) session.user.id = token.id as string;
      const s = session as SessionWithToken;
      s.apiToken = token.apiToken as string | undefined;
      s.is_staff = token.is_staff as boolean;
      s.is_superuser = token.is_superuser as boolean;
      return session;
    },
  },
  pages: { signIn: "/login" },
});
