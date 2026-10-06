"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

function AutoLoginWorker() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const ticket = searchParams.get("ticket");
  const [error, setError] = useState<string | null>(null);
  const attempted = useRef(false);

  useEffect(() => {
    if (attempted.current) return;
    if (!ticket) {
      router.replace("/bo/login");
      return;
    }
    attempted.current = true;

    signIn("credentials", { ticket, redirect: false })
      .then((result) => {
        if (result?.ok) {
          router.replace("/bo/dashboard");
        } else {
          setError(result?.error || "Auto-login failed");
          setTimeout(() => router.replace("/bo/login"), 2000);
        }
      })
      .catch(() => {
        router.replace("/bo/login");
      });
  }, [ticket, router]);

  if (error) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6 bg-white">
        <p className="text-sm text-gray-600">{error} — redirecting to login…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-white">
      <p className="text-sm text-gray-500">Signing in…</p>
    </main>
  );
}

export default function AutoLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center p-6 bg-white">
          <p className="text-sm text-gray-500">Loading…</p>
        </main>
      }
    >
      <AutoLoginWorker />
    </Suspense>
  );
}
