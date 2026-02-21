"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { DataTable, THead, TH, TBody, TR, TD } from "@/components/ui/Table";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { djangoBaseUrl } from "@/lib/django";
import { useMe } from "@/components/bo/me-context";

type AuditEntry = {
  id: number;
  user: { id: number; email: string; name?: string } | null;
  action: string;
  target_type: string;
  target_id: string;
  detail: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
};

type AuditResponse = {
  results: AuditEntry[];
  count: number;
  page: number;
  num_pages: number;
  has_next: boolean;
  has_previous: boolean;
};

const ACTION_TONES: Record<string, "good" | "warn" | "bad" | "accent" | "neutral" | "teal"> = {
  "product.create": "good",
  "product.update": "accent",
  "product.archive": "warn",
  "product.unarchive": "good",
  "product.image_delete": "bad",
  "product.images_upload": "accent",
  "order.bulk_status_update": "warn",
  "inventory.movement_create": "teal",
  "staff.invite": "good",
  "staff.role_change": "warn",
  "staff.deactivate": "bad",
};

export default function ActivityLogPage() {
  const me = useMe();
  const [data, setData] = useState<AuditResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchLog = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const url = `${djangoBaseUrl()}/bo/api/audit-log/?page=${p}`;
      const res = await fetch(url, { credentials: "include", headers: { Accept: "application/json" } });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLog(page);
  }, [fetchLog, page]);

  const fmtDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activity Log"
        subtitle={me.is_superuser ? "All staff actions" : "Your recent actions"}
      />

      <Card>
        <CardContent className="p-0">
          {loading && !data ? (
            <div className="p-8 text-center text-sm text-gray-500">Loading...</div>
          ) : data && data.results.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">No activity recorded yet.</div>
          ) : data ? (
            <>
              <DataTable>
                <THead density="compact">
                  <TH density="compact">When</TH>
                  {me.is_superuser && <TH density="compact">User</TH>}
                  <TH density="compact">Action</TH>
                  <TH density="compact">Target</TH>
                  <TH density="compact">Details</TH>
                  <TH density="compact">IP</TH>
                </THead>
                <TBody>
                  {data.results.map((entry) => (
                    <TR key={entry.id} hoverable={false}>
                      <TD density="compact" subtle>
                        {fmtDate(entry.created_at)}
                      </TD>
                      {me.is_superuser && (
                        <TD density="compact">{entry.user?.name || entry.user?.email || "—"}</TD>
                      )}
                      <TD density="compact">
                        <Badge tone={ACTION_TONES[entry.action] ?? "neutral"}>
                          {entry.action}
                        </Badge>
                      </TD>
                      <TD density="compact">
                        {entry.target_type ? `${entry.target_type} #${entry.target_id}` : "—"}
                      </TD>
                      <TD density="compact" subtle className="max-w-xs truncate">
                        {Object.keys(entry.detail).length > 0
                          ? JSON.stringify(entry.detail)
                          : "—"}
                      </TD>
                      <TD density="compact" subtle>
                        {entry.ip_address ?? "—"}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </DataTable>

              {data.num_pages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
                  <span className="text-xs text-gray-500">
                    Page {data.page} of {data.num_pages} ({data.count} entries)
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!data.has_previous}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!data.has_next}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
