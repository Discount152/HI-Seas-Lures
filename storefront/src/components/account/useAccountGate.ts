"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

export function useAccountGate() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading, user } = useAuth();

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) router.push("/account/login");
  }, [isAuthenticated, authLoading, router]);

  return { isAuthenticated, authLoading, user };
}
