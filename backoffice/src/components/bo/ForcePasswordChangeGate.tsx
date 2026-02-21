"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useMe } from "@/components/bo/me-context";

const CHANGE_PASSWORD_PATH = "/change-password";

/**
 * When me.must_change_password is true, redirect to the change-password page
 * and block access to other backoffice routes until they change their password.
 */
export default function ForcePasswordChangeGate({ children }: { children: React.ReactNode }) {
  const me = useMe();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!me.must_change_password) return;
    if (pathname === CHANGE_PASSWORD_PATH) return;
    router.replace(CHANGE_PASSWORD_PATH);
  }, [me.must_change_password, pathname, router]);

  if (me.must_change_password && pathname !== CHANGE_PASSWORD_PATH) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center p-6">
        <p className="text-sm text-gray-500">Redirecting to set your password…</p>
      </div>
    );
  }

  return <>{children}</>;
}
