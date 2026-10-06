"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import PageHeader from "@/bo/components/PageHeader";
import { Card, CardHeader, CardTitle } from "@/bo/ui/Card";
import { getMe } from "@/bo/lib/me";

/** Role → section access (view = view only, view+mgmt = full, — = no access). Matches Staff Role Assignment. */
const ROLES_REFERENCE: {
  role: string;
  dashboard: string;
  orders: string;
  products: string;
  inventory: string;
  customers: string;
  discounts: string;
  settings: string;
}[] = [
  { role: "Superuser", dashboard: "view+mgmt", orders: "view+mgmt", products: "view+mgmt", inventory: "view+mgmt", customers: "view+mgmt", discounts: "view+mgmt", settings: "manage" },
  { role: "Store Manager", dashboard: "view+mgmt", orders: "view+mgmt", products: "view+mgmt", inventory: "view+mgmt", customers: "view+mgmt", discounts: "view+mgmt", settings: "manage" },
  { role: "Customer Service Rep", dashboard: "view", orders: "view+mgmt", products: "—", inventory: "—", customers: "view+mgmt", discounts: "view", settings: "—" },
  { role: "Warehouse Staff", dashboard: "view", orders: "view", products: "view", inventory: "view+mgmt", customers: "—", discounts: "—", settings: "—" },
  { role: "Marketing Editor", dashboard: "view", orders: "—", products: "view+mgmt", inventory: "—", customers: "view", discounts: "view", settings: "—" },
  { role: "Analytics Viewer", dashboard: "view", orders: "view", products: "view", inventory: "view", customers: "view", discounts: "view", settings: "—" },
  { role: "Staff", dashboard: "—", orders: "—", products: "—", inventory: "—", customers: "—", discounts: "—", settings: "—" },
];

function AccCell({ value }: { value: string }) {
  const cls =
    value === "—" ? "acc acc-none" : value === "view" ? "acc acc-view" : "acc acc-full";
  return <span className={cls}>{value}</span>;
}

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
    <div>
      <PageHeader title="Roles" subtitle="Your role and how permissions map to roles" />

      <div className="grid" style={{ marginBottom: 16 }}>
        <Card className="col-6">
          <CardHeader>
            <CardTitle>Your role</CardTitle>
          </CardHeader>
          {loading ? (
            <p className="sec-note">Loading…</p>
          ) : (
            <>
              {role && (
                <div style={{ fontSize: 16, fontWeight: 600, color: "var(--text)" }}>{role}</div>
              )}
              <p style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 8, lineHeight: 1.5 }}>
                Superusers see full access. Other roles are assigned in Settings → Staff. Staff with no role have no granular permissions.
              </p>
            </>
          )}
        </Card>
        <Card className="col-6">
          <CardHeader>
            <CardTitle>Your permissions</CardTitle>
          </CardHeader>
          {loading ? (
            <p className="sec-note">Loading…</p>
          ) : permissions.length === 0 ? (
            <p className="sec-note">None (staff with no role or no granular permissions).</p>
          ) : (
            <div className="perm-list">
              {permissions.map((p) => (
                <span key={p} className="p">
                  {p}
                </span>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Roles reference</CardTitle>
            <div className="card-sub">view = view only · view+mgmt = view and edit · — = no access</div>
          </div>
        </CardHeader>
        <div className="table-scroll" style={{ margin: "0 -18px -18px" }}>
          <table className="data">
            <thead>
              <tr>
                <th>Role</th>
                <th>Dashboard</th>
                <th>Orders</th>
                <th>Products</th>
                <th>Inventory</th>
                <th>Customers</th>
                <th>Discounts</th>
                <th>Settings</th>
              </tr>
            </thead>
            <tbody>
              {ROLES_REFERENCE.map((row) => (
                <tr key={row.role}>
                  <td className="cell-strong">{row.role}</td>
                  <td><AccCell value={row.dashboard} /></td>
                  <td><AccCell value={row.orders} /></td>
                  <td><AccCell value={row.products} /></td>
                  <td><AccCell value={row.inventory} /></td>
                  <td><AccCell value={row.customers} /></td>
                  <td><AccCell value={row.discounts} /></td>
                  <td><AccCell value={row.settings} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Link href="/bo/settings" className="backlink">
        <ChevronLeft strokeWidth={2} style={{ height: 15, width: 15 }} />
        Back to Settings
      </Link>
    </div>
  );
}
