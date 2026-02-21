"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getMe } from "@/lib/me";

/** Phase 8: User/Roles — show current role and permission mapping. */
export default function RolesSettingsPage() {
  const [role, setRole] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    setLoading(true);
    const { status, data } = await getMe();
    if (status === 200 && data) {
      setRole(data.role ?? "Staff");
      setPermissions(data.permissions ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    queueMicrotask(() => fetchMe());
  }, [fetchMe]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roles"
        subtitle="Your role and how permissions map to roles"
      />
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Your role</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {loading && <p className="text-sm text-gray-500">Loading…</p>}
          {!loading && role && (
            <p className="text-sm font-medium text-gray-900">{role}</p>
          )}
          <p className="text-xs text-gray-500 mt-2">
            Roles are derived from your permissions. Staff management (invite, assign) is under Settings → Staff. Existing permission checks (usePermissions, PermissionGuard) are unchanged.
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Your permissions</CardTitle>
        </CardHeader>
        <CardContent>
          {permissions.length === 0 && !loading && <p className="text-sm text-gray-500">None (staff with no granular permissions).</p>}
          <ul className="text-sm text-gray-700 list-disc list-inside space-y-1">
            {permissions.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <p className="text-sm">
        <Link href="/settings" className="text-indigo-600 hover:text-indigo-700">← Back to Settings</Link>
      </p>
    </div>
  );
}
