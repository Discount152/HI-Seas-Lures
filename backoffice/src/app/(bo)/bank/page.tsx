"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { DataTable, TBody, THead, TD, TH, TR } from "@/components/ui/Table";
import {
  getBankTransactions,
  importBankTransactionsCsv,
  type BankTransactionItem,
} from "@/lib/metrics";
import { useCurrency } from "@/contexts/CurrencyContext";
import { usePermissions } from "@/hooks/usePermissions";

export default function BankPage() {
  const { formatCents } = useCurrency();
  const { can } = usePermissions();
  const canManage = can("bo.manage_bank_transactions");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [filterReconciled, setFilterReconciled] = useState<"all" | "yes" | "no">("all");
  const [transactions, setTransactions] = useState<BankTransactionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchList = useCallback(async () => {
    const params: { date_from?: string; date_to?: string; has_order?: "true" | "false"; has_purchase?: "true" | "false" } = {};
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;
    if (filterReconciled === "no") {
      params.has_order = "false";
      params.has_purchase = "false";
    }
    const { status, data } = await getBankTransactions(params);
    let list: BankTransactionItem[] = status === 200 && data ? data.results : [];
    if (filterReconciled === "yes") {
      list = list.filter((t) => t.order_id != null || t.purchase_id != null);
    }
    setTransactions(list);
  }, [dateFrom, dateTo, filterReconciled]);

  useEffect(() => {
    setLoading(true);
    fetchList().finally(() => setLoading(false));
  }, [fetchList]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !canManage) return;
    setUploading(true);
    setUploadMessage(null);
    const { status, data } = await importBankTransactionsCsv(file);
    setUploading(false);
    e.target.value = "";
    if (status === 200 && data) {
      setUploadMessage({ type: "success", text: `Imported ${data.created} transaction(s).${data.errors.length ? ` ${data.errors.length} row(s) skipped.` : ""}` });
      fetchList();
    } else {
      setUploadMessage({ type: "error", text: "Import failed." });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bank"
        subtitle="Import bank statement CSV and reconcile with orders or purchases"
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Import</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-gray-600">
            CSV columns: <strong>date</strong> (YYYY-MM-DD or DD-MM-YYYY), <strong>amount</strong> (decimal, negative = debit), <strong>currency</strong> (optional), <strong>counterparty_name</strong> or counterparty, <strong>reference</strong> (optional).
          </p>
          {canManage && (
            <div className="flex items-center gap-2">
              <input
                type="file"
                accept=".csv,text/csv"
                className="text-sm file:mr-2 file:rounded file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-indigo-700"
                disabled={uploading}
                onChange={handleFileUpload}
              />
              {uploading && <span className="text-sm text-gray-500">Uploading…</span>}
            </div>
          )}
          {uploadMessage && (
            <p className={`text-sm ${uploadMessage.type === "success" ? "text-green-700" : "text-red-600"}`}>
              {uploadMessage.text}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Filters</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1">From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Reconciled</label>
            <select
              value={filterReconciled}
              onChange={(e) => setFilterReconciled(e.target.value as "all" | "yes" | "no")}
              className="border border-gray-300 rounded px-2 py-1.5 text-sm"
            >
              <option value="all">All</option>
              <option value="yes">Linked to order/purchase</option>
              <option value="no">Not linked</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Transactions</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading && <div className="p-4 text-sm text-gray-500">Loading…</div>}
          {!loading && (
            <DataTable>
              <THead>
                <TH>Date</TH>
                <TH align="right">Amount</TH>
                <TH>Counterparty</TH>
                <TH>Reference</TH>
                <TH>Order</TH>
                <TH>Purchase</TH>
              </THead>
              <TBody>
                {transactions.map((t) => (
                  <TR key={t.id}>
                    <TD>{new Date(t.date).toLocaleDateString()}</TD>
                    <TD align="right" className={t.amount_cents >= 0 ? "text-green-700" : "text-red-700"}>
                      {formatCents(Math.abs(t.amount_cents))}{t.amount_cents < 0 ? " (debit)" : ""}
                    </TD>
                    <TD className="max-w-[180px] truncate" title={t.counterparty_name}>
                      {t.counterparty_name || "—"}
                    </TD>
                    <TD className="max-w-[200px] truncate" title={t.reference}>
                      {t.reference || "—"}
                    </TD>
                    <TD>
                      {t.order_id ? (
                        <a href={`/orders?open=${t.order_id}`} className="text-indigo-600 hover:underline">
                          #{t.order_id}
                        </a>
                      ) : (
                        "—"
                      )}
                    </TD>
                    <TD>
                      {t.purchase_id ? (
                        <a href={`/purchases/${t.purchase_id}`} className="text-indigo-600 hover:underline">
                          #{t.purchase_id}
                        </a>
                      ) : (
                        "—"
                      )}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </DataTable>
          )}
          {!loading && transactions.length === 0 && (
            <div className="p-4 text-sm text-gray-500">No transactions. Import a CSV to get started.</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
