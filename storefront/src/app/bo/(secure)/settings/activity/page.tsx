"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import PageHeader from "@/bo/components/PageHeader";
import { DataTable, THead, TH, TBody, TR, TD } from "@/bo/ui/Table";
import { Badge } from "@/bo/ui/Badge";
import { Button } from "@/bo/ui/Button";
import { apiGet } from "@/bo/lib/api";
import { useMe } from "@/bo/components/me-context";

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
      const { status, data } = await apiGet<AuditResponse>(`/bo/api/audit-log/?page=${p}`);
      if (status === 200 && data) {
        setData(data);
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
    <div>
      <PageHeader
        title="Activity Log"
        subtitle={me.is_superuser ? "All staff actions" : "Your recent actions"}
      />

      {loading && !data ? (
        <p className="sec-note" style={{ padding: "32px 0", textAlign: "center" }}>Loading…</p>
      ) : data && data.results.length === 0 ? (
        <p className="sec-note" style={{ padding: "32px 0", textAlign: "center" }}>No activity recorded yet.</p>
      ) : data ? (
        <DataTable>
          <THead>
            <TH>When</TH>
            {me.is_superuser && <TH>User</TH>}
            <TH>Action</TH>
            <TH>Target</TH>
            <TH>Details</TH>
            <TH>IP</TH>
          </THead>
          <TBody>
            {data.results.map((entry) => (
              <TR key={entry.id} hoverable={false}>
                <TD subtle>{fmtDate(entry.created_at)}</TD>
                {me.is_superuser && (
                  <TD>{entry.user?.name || entry.user?.email || "—"}</TD>
                )}
                <TD>
                  <Badge tone={ACTION_TONES[entry.action] ?? "neutral"} dot={false}>
                    {entry.action}
                  </Badge>
                </TD>
                <TD>
                  {entry.target_type ? `${entry.target_type} #${entry.target_id}` : "—"}
                </TD>
                <TD
                  subtle
                  title={
                    Object.keys(entry.detail).length > 0
                      ? JSON.stringify(entry.detail)
                      : undefined
                  }
                  className="cell-mono"
                >
                  {Object.keys(entry.detail).length > 0
                    ? JSON.stringify(entry.detail)
                    : "—"}
                </TD>
                <TD subtle className="cell-mono">
                  {entry.ip_address ?? "—"}
                </TD>
              </TR>
            ))}
          </TBody>
          {data.num_pages > 1 && (
            <tfoot>
              <tr>
                <td colSpan={me.is_superuser ? 6 : 5} style={{ padding: 0, border: 0 }}>
                  <div className="pager">
                    <span className="info">
                      Page <b>{data.page}</b> of <b>{data.num_pages}</b> ({data.count} entries)
                    </span>
                    <div className="btns">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={!data.has_previous}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={!data.has_next}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                </td>
              </tr>
            </tfoot>
          )}
        </DataTable>
      ) : null}

      <Link href="/bo/settings" className="backlink">
        <ChevronLeft strokeWidth={2} style={{ height: 15, width: 15 }} />
        Back to Settings
      </Link>
    </div>
  );
}
