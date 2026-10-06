"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { DataTable, TBody, THead, TD, TH, TR } from "@/components/ui/Table";
import { getDocumentsList, type DocumentArchiveItem } from "@/lib/metrics";
import { mediaUrl } from "@/lib/urls";
import { useWorkersApi, apiGetBlob } from "@/lib/api";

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
    if (d.linked_type === "order") return `/orders?open=${d.linked_id}`;
    if (d.linked_type === "purchase") return `/finance/purchases/${d.linked_id}`;
    if (d.linked_type === "payroll") return `/payroll`;
    return "#";
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Documents"
        subtitle="Archive of documents linked to orders, purchases, and payroll (7-year retention)"
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Filters</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Type</label>
            <select
              value={filters.kind}
              onChange={(e) => setFilters((f) => ({ ...f, kind: e.target.value }))}
              className="border border-gray-300 rounded px-2 py-1.5 text-sm"
            >
              <option value="">All</option>
              {Object.entries(KIND_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Linked to</label>
            <select
              value={filters.linked_type}
              onChange={(e) => setFilters((f) => ({ ...f, linked_type: e.target.value }))}
              className="border border-gray-300 rounded px-2 py-1.5 text-sm"
            >
              <option value="">All</option>
              {Object.entries(LINKED_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">From</label>
            <input
              type="date"
              value={filters.date_from}
              onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value }))}
              className="border border-gray-300 rounded px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">To</label>
            <input
              type="date"
              value={filters.date_to}
              onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value }))}
              className="border border-gray-300 rounded px-2 py-1.5 text-sm"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading && <div className="p-8 text-center text-gray-500">Loading…</div>}
          {!loading && (
            <DataTable>
              <THead>
                <TH>Type</TH>
                <TH>Linked to</TH>
                <TH>File</TH>
                <TH>Uploaded</TH>
              </THead>
              <TBody>
                {data.map((d) => (
                  <TR key={d.id}>
                    <TD>{KIND_LABELS[d.kind] ?? d.kind}</TD>
                    <TD>
                      <Link
                        href={linkHref(d)}
                        className="text-indigo-600 hover:text-indigo-800"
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
                            className="text-indigo-600 hover:text-indigo-800 bg-transparent border-none cursor-pointer p-0 font-inherit text-left"
                          >
                            {d.file_name ?? "Download"}
                          </button>
                        ) : (
                          <a
                            href={mediaUrl(d.file)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-600 hover:text-indigo-800"
                          >
                            {d.file_name ?? "Download"}
                          </a>
                        )
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </TD>
                    <TD className="text-gray-600">
                      {new Date(d.uploaded_at).toLocaleDateString()}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </DataTable>
          )}
          {!loading && data.length === 0 && (
            <div className="p-8 text-center text-gray-500">No documents match the filters.</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
