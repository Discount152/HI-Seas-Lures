"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { Container } from "@/components/ui";

export default function LogoutPage() {
  const router = useRouter();
  const { logout } = useAuth();

  useEffect(() => {
    logout().then(() => router.push("/"));
  }, [logout, router]);

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <Container className="py-20">
        <div className="flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900 mx-auto mb-3" />
            <p className="text-slate-500">Logging out...</p>
          </div>
        </div>
      </Container>
    </div>
  );
}
