"use client";

import { createContext, useCallback, useContext, useEffect, type ReactNode } from "react";
import { useSession, signIn as authSignIn, signOut as authSignOut } from "next-auth/react";
import { setAuthTokenGetter } from "@/lib/api";

type AuthContextType = {
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const loading = status === "loading";

  useEffect(() => {
    const token = (session as { apiToken?: string })?.apiToken ?? null;
    setAuthTokenGetter(() => Promise.resolve(token));
    return () => setAuthTokenGetter(null);
  }, [session]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await authSignIn("credentials", { email, password, redirect: false });
    if (result?.error) throw new Error(result.error);
    if (!result?.ok) throw new Error("Login failed");
  }, []);

  const logout = useCallback(async () => {
    await authSignOut({ redirect: false });
  }, []);

  return (
    <AuthContext.Provider value={{ loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
