/**
 * Auth.js configuration - credentials provider, JWT strategy.
 * Login/signup delegates to Hono API; session stores API token for authenticated requests.
 */
import NextAuth from "next-auth";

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
import Credentials from "next-auth/providers/credentials";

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
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const res = await fetch(`${API_URL}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: credentials.email,
            password: credentials.password,
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Invalid email or password");
        }
        const data = await res.json();
        if (!data.success || !data.user) return null;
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
