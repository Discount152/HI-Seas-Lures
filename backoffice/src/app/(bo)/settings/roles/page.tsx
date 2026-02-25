"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getMe } from "@/lib/me";

/** Role → section access (view = view only, view+mgmt = full, — = no access). Matches Staff Role Assignment. */
const ROLES_REFERENCE: { role: string; dashboard: string; orders: string; products: string; inventory: string; customers: string; discounts: string; settings: string }[] = [
  { role: "Superuser", dashboard: "view+mgmt", orders: "view+mgmt", products: "view+mgmt", inventory: "view+mgmt", customers: "view+mgmt", discounts: "view+mgmt", settings: "manage" },
  { role: "Store Manager", dashboard: "view+mgmt", orders: "view+mgmt", products: "view+mgmt", inventory: "view+mgmt", customers: "view+mgmt", discounts: "view+mgmt", settings: "manage" },
  { role: "Customer Service Rep", dashboard: "view", orders: "view+mgmt", products: "—", inventory: "—", customers: "view+mgmt", discounts: "view", settings: "—" },
  { role: "Warehouse Staff", dashboard: "view", orders: "view", products: "view", inventory: "view+mgmt", customers: "—", discounts: "—", settings: "—" },
  { role: "Marketing Editor", dashboard: "view", orders: "—", products: "view+mgmt", inventory: "—", customers: "view", discounts: "view", settings: "—" },
  { role: "Analytics Viewer", dashboard: "view", orders: "view", products: "view", inventory: "view", customers: "view", discounts: "view", settings: "—" },
  { role: "Staff", dashboard: "—", orders: "—", products: "—", inventory: "—", customers: "—", discounts: "—", settings: "—" },
];

/** Phase 8: User/Roles — show current role, permissions, and reference table. */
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
            Superusers see full access. Other roles are assigned in Settings → Staff. Staff with no role have no granular permissions.
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Your permissions</CardTitle>
        </CardHeader>
        <CardContent>
          {loading && <p className="text-sm text-gray-500">Loading…</p>}
          {!loading && permissions.length === 0 && <p className="text-sm text-gray-500">None (staff with no role or no granular permissions).</p>}
          {!loading && permissions.length > 0 && (
            <ul className="text-sm text-gray-700 list-disc list-inside space-y-1">
              {permissions.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Roles reference</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-gray-500 mb-3">
            What each role can access: view = view only, view+mgmt = view and edit, — = no access.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 pr-4 font-medium text-gray-700">Role</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-700">Dashboard</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-700">Orders</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-700">Products</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-700">Inventory</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-700">Customers</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-700">Discounts</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-700">Settings</th>
                </tr>
              </thead>
              <tbody>
                {ROLES_REFERENCE.map((row) => (
                  <tr key={row.role} className="border-b border-gray-100">
                    <td className="py-2 pr-4 font-medium text-gray-900">{row.role}</td>
                    <td className="py-2 pr-4 text-gray-600">{row.dashboard}</td>
                    <td className="py-2 pr-4 text-gray-600">{row.orders}</td>
                    <td className="py-2 pr-4 text-gray-600">{row.products}</td>
                    <td className="py-2 pr-4 text-gray-600">{row.inventory}</td>
                    <td className="py-2 pr-4 text-gray-600">{row.customers}</td>
                    <td className="py-2 pr-4 text-gray-600">{row.discounts}</td>
                    <td className="py-2 pr-4 text-gray-600">{row.settings}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      <p className="text-sm">
        <Link href="/settings" className="text-indigo-600 hover:text-indigo-700">← Back to Settings</Link>
      </p>
    </div>
  );
}
