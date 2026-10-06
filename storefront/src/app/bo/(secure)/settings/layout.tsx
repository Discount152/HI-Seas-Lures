"use client";

import Link from "next/link";
import { PermissionGuard } from "@/bo/components/PermissionGuard";
import { Card } from "@/bo/ui/Card";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <PermissionGuard
      permission="bo.manage_settings"
      fallback={
        <Card>
          <p className="sec-note" style={{ padding: "32px 0", textAlign: "center" }}>
            You don&apos;t have access to Settings.
          </p>
          <div style={{ textAlign: "center" }}>
            <Link href="/bo/dashboard" className="backlink" style={{ marginTop: 0 }}>
              Back to Dashboard
            </Link>
          </div>
        </Card>
      }
    >
      {children}
    </PermissionGuard>
  );
}
