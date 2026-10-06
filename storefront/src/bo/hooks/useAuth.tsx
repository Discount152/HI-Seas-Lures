"use client";

import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from "react";
import { useSession, signIn as authSignIn, signOut as authSignOut } from "next-auth/react";
import { setAuthTokenGetter } from "@/bo/lib/api";

export const BO_API_TOKEN_KEY = "hi_seas_bo_api_token";

function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  const t = localStorage.getItem(BO_API_TOKEN_KEY);
  return t && t.length > 0 ? t : null;
}

type AuthContextType = {
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const loading = status === "loading";
  const sessionRef = useRef(session);
  sessionRef.current = session;

  useEffect(() => {
    const getter = (): Promise<string | null> => {
      const fromSession = (sessionRef.current as { apiToken?: string } | undefined)?.apiToken;
      if (fromSession) return Promise.resolve(fromSession);
      return Promise.resolve(getStoredToken());
    };
    setAuthTokenGetter(getter);
    return () => setAuthTokenGetter(null);
  }, []);

  useEffect(() => {
    const token = (session as { apiToken?: string })?.apiToken;
    if (token && typeof window !== "undefined") {
      localStorage.setItem(BO_API_TOKEN_KEY, token);
    }
  }, [session]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await authSignIn("credentials", {
      email,
      password,
      staffOnly: "true",
      redirect: false,
    });
    if (result?.error) throw new Error(result.error);
    if (!result?.ok) throw new Error("Login failed");
  }, []);

  const logout = useCallback(async () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(BO_API_TOKEN_KEY);
    }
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
