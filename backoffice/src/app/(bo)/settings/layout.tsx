"use client";

import Link from "next/link";
import { PermissionGuard } from "@/components/bo/PermissionGuard";
import { Card, CardContent } from "@/components/ui/Card";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <PermissionGuard
      permission="bo.manage_settings"
      fallback={
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-gray-600">You don’t have access to Settings.</p>
            <Link
              href="/dashboard"
              className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-500"
            >
              Back to Dashboard
            </Link>
          </CardContent>
        </Card>
      }
    >
      {children}
    </PermissionGuard>
  );
}
