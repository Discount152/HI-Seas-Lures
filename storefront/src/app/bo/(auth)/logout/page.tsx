"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/bo/hooks/useAuth";

export default function BackofficeLogoutPage() {
  const router = useRouter();
  const { logout } = useAuth();

  useEffect(() => {
    logout().then(() => router.replace("/bo/login"));
  }, [logout, router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-6">
      <p className="text-sm text-slate-500">Signing out...</p>
    </main>
  );
}
