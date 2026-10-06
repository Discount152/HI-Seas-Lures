"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import PageHeader from "@/bo/components/PageHeader";
import { TBody, THead, TD, TH, TR } from "@/bo/ui/Table";
import { getDocumentsList, type DocumentArchiveItem } from "@/bo/lib/metrics";
import { mediaUrl } from "@/bo/lib/urls";
import { useWorkersApi, apiGetBlob } from "@/bo/lib/api";

const KIND_LABELS: Record<string, string> = {
  outgoing_invoice: "Outgoing invoice",
  incoming_invoice: "Incoming invoice",
  receipt: "Receipt",
  payslip: "Payslip",
};

const LINKED_TYPE_LABELS: Record<string, string> = {
  order: "Order",
  purchase: "Purchase",
  payroll: "Payroll",
};

export default function DocumentsPage() {
  const workersApi = useWorkersApi();
  const [filters, setFilters] = useState({
    kind: "",
    linked_type: "",
    date_from: "",
    date_to: "",
  });
  const [data, setData] = useState<DocumentArchiveItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchList = useCallback(async () => {
    setLoading(true);
    const { status, data: res } = await getDocumentsList({
      kind: filters.kind || undefined,
      linked_type: filters.linked_type || undefined,
      date_from: filters.date_from || undefined,
      date_to: filters.date_to || undefined,
    });
    if (status === 200 && res) setData(res.results);
    else setData([]);
    setLoading(false);
  }, [filters.kind, filters.linked_type, filters.date_from, filters.date_to]);

  useEffect(() => {
    queueMicrotask(() => fetchList());
  }, [fetchList]);

  const linkHref = (d: DocumentArchiveItem) => {
    if (d.linked_type === "order") return `/bo/orders?open=${d.linked_id}`;
    if (d.linked_type === "purchase") return `/bo/finance/purchases/${d.linked_id}`;
    if (d.linked_type === "payroll") return `/bo/payroll`;
    return "#";
  };

  return (
    <div>
      <PageHeader
        title="Documents"
        subtitle="Archive of documents linked to orders, purchases, and payroll · 7-year retention"
      />

      <div className="toolbar">
        <div className="filters">
          <div className="field">
            <label>Type</label>
            <select
              value={filters.kind}
              onChange={(e) => setFilters((f) => ({ ...f, kind: e.target.value }))}
            >
              <option value="">All</option>
              {Object.entries(KIND_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Linked to</label>
            <select
              value={filters.linked_type}
              onChange={(e) => setFilters((f) => ({ ...f, linked_type: e.target.value }))}
            >
              <option value="">All</option>
              {Object.entries(LINKED_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>From</label>
            <input
              type="date"
              value={filters.date_from}
              onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value }))}
            />
          </div>
          <div className="field">
            <label>To</label>
            <input
              type="date"
              value={filters.date_to}
              onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value }))}
            />
          </div>
        </div>
      </div>

      <div className="table-card">
        <div className="table-head">
          <div className="t">
            Documents <span>({data.length})</span>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>
            Loading…
          </div>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data">
                <THead>
                  <tr>
                    <TH style={{ width: 180 }}>Type</TH>
                    <TH style={{ width: 170 }}>Linked to</TH>
                    <TH>File</TH>
                    <TH style={{ width: 130 }}>Uploaded</TH>
                  </tr>
                </THead>
                <TBody>
                  {data.map((d) => (
                    <TR key={d.id}>
                      <TD>{KIND_LABELS[d.kind] ?? d.kind}</TD>
                      <TD>
                        <Link
                          href={linkHref(d)}
                          className="link-mono"
                          style={{ fontFamily: "var(--font)", fontWeight: 500 }}
                        >
                          {LINKED_TYPE_LABELS[d.linked_type] ?? d.linked_type} #{d.linked_id}
                        </Link>
                      </TD>
                      <TD>
                        {d.file ? (
                          workersApi ? (
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await apiGetBlob(d.file!);
                                if (!res.ok) return;
                                const blob = await res.blob();
                                const a = document.createElement("a");
                                a.href = URL.createObjectURL(blob);
                                a.download = d.file_name ?? "document";
                                a.click();
                                URL.revokeObjectURL(a.href);
                              }}
                              className="link-mono"
                              style={{ background: "none", border: 0, cursor: "pointer", padding: 0 }}
                            >
                              {d.file_name ?? "Download"}
                            </button>
                          ) : (
                            <a
                              href={mediaUrl(d.file)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="link-mono"
                            >
                              {d.file_name ?? "Download"}
                            </a>
                          )
                        ) : (
                          <span style={{ color: "var(--muted-2)" }}>—</span>
                        )}
                      </TD>
                      <TD subtle>
                        {new Date(d.uploaded_at).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </table>
            </div>
            {data.length === 0 && (
              <div style={{ padding: "32px 16px", textAlign: "center", color: "var(--muted-2)", fontSize: 13 }}>
                No documents match the filters.
              </div>
            )}
          </>
        )}
      </div>

      <div className="footnote">
        <Info strokeWidth={1.9} />
        Every document cross-links to its order, purchase, or payroll record
      </div>
    </div>
  );
}
