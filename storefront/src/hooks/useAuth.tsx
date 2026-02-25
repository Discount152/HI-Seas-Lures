"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  type ReactNode,
} from "react";
import { useSession, signIn as authSignIn, signOut as authSignOut } from "next-auth/react";
import type { AuthUser } from "@/lib/api";
import { setAuthTokenGetter } from "@/lib/api";
import { signupUser as apiSignup } from "@/lib/api";

type AuthContextType = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  signup: (email: string, password: string, passwordConfirm: string) => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

function sessionToUser(
  session: { user?: { id?: string; email?: string | null }; apiToken?: string } | null
): AuthUser | null {
  if (!session?.user?.email) return null;
  const s = session as {
    user?: { id?: string; email?: string };
    is_member?: boolean;
    is_staff?: boolean;
    is_superuser?: boolean;
    customer_group?: { id: number; name: string; slug: string } | null;
  };
  return {
    id: parseInt(session.user!.id ?? "0", 10),
    email: session.user!.email!,
    is_member: s.is_member ?? false,
    is_staff: s.is_staff ?? false,
    is_superuser: s.is_superuser ?? false,
    customer_group: s.customer_group ?? null,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const loading = status === "loading";

  useEffect(() => {
    const token = (session as { apiToken?: string })?.apiToken ?? null;
    setAuthTokenGetter(() => Promise.resolve(token));
    return () => setAuthTokenGetter(null);
  }, [session]);

  const user = sessionToUser(session);
  const refresh = useCallback(async () => {
    // Session is managed by Auth.js; no explicit refresh needed
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await authSignIn("credentials", {
      email,
      password,
      redirect: false,
    });
    if (result?.error) throw new Error(result.error);
    if (!result?.ok) throw new Error("Login failed");
  }, []);

  const logout = useCallback(async () => {
    await authSignOut({ redirect: false });
  }, []);

  const signup = useCallback(
    async (email: string, password: string, passwordConfirm: string) => {
      try {
        await apiSignup(email, password, passwordConfirm);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes("fetch") ||
          msg.includes("Network") ||
          msg.includes("Failed to fetch")
        ) {
          throw new Error(
            "Could not reach the API. Is it running? Start it with: cd packages/api && pnpm dev"
          );
        }
        throw err;
      }
      await authSignIn("credentials", { email, password, redirect: false });
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        loading,
        login,
        logout,
        signup,
        refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
