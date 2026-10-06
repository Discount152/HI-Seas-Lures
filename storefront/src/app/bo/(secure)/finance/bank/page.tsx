"use client";



import { useCallback, useEffect, useState } from "react";

import { Upload } from "lucide-react";

import { Card, CardHeader, CardTitle } from "@/bo/ui/Card";

import { DataTable, TBody, THead, TD, TH, TR } from "@/bo/ui/Table";

import {

  getBankTransactions,

  importBankTransactionsCsv,

  type BankTransactionItem,

} from "@/bo/lib/metrics";

import { useCurrency } from "@/bo/contexts/CurrencyContext";

import { usePermissions } from "@/bo/hooks/usePermissions";



export default function FinanceBankPage() {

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

  const fileInputId = "bank-csv-upload";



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



  const unlinkedCount = transactions.filter((t) => t.order_id == null && t.purchase_id == null).length;



  return (

    <div>

      <Card style={{ marginBottom: 16 }}>

        <CardHeader>

          <div>

            <CardTitle>Import transactions</CardTitle>

            <div className="card-sub">CSV: date · amount (negative = debit) · currency · counterparty · reference</div>

          </div>

        </CardHeader>

        <div className="dropzone">

          <div className="di">

            <Upload strokeWidth={1.8} />

          </div>

          <div style={{ flex: 1 }}>

            <div className="dt">Drop a bank CSV here, or choose a file</div>

            <div className="dm">Reconciliation matches transactions to orders and purchases automatically.</div>

            {uploadMessage && (

              <p className={uploadMessage.type === "success" ? "msg-ok" : "msg-err"} style={{ marginTop: 8 }}>

                {uploadMessage.text}

              </p>

            )}

          </div>

          {canManage && (

            <>

              <label htmlFor={fileInputId} className="btn btn-ghost" style={{ cursor: uploading ? "wait" : "pointer" }}>

                {uploading ? "Uploading…" : "Choose file"}

              </label>

              <input

                id={fileInputId}

                type="file"

                accept=".csv,text/csv"

                className="sr-only"

                disabled={uploading}

                onChange={handleFileUpload}

              />

            </>

          )}

        </div>

      </Card>



      <div className="toolbar">

        <div className="filters">

          <div className="field">

            <label>From</label>

            <input

              type="date"

              value={dateFrom}

              onChange={(e) => setDateFrom(e.target.value)}

            />

          </div>

          <div className="field">

            <label>To</label>

            <input

              type="date"

              value={dateTo}

              onChange={(e) => setDateTo(e.target.value)}

            />

          </div>

          <div className="field">

            <label>Reconciled</label>

            <select

              value={filterReconciled}

              onChange={(e) => setFilterReconciled(e.target.value as "all" | "yes" | "no")}

            >

              <option value="all">All</option>

              <option value="yes">Linked to order/purchase</option>

              <option value="no">Not linked</option>

            </select>

          </div>

        </div>

      </div>



      {loading && (

        <div style={{ padding: "32px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>

          Loading…

        </div>

      )}



      {!loading && (

        <>

          <DataTable title={<>Transactions <span>({transactions.length})</span></>}>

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

                  <TD subtle>{new Date(t.date).toLocaleDateString()}</TD>

                  <TD align="right">

                    <span className={t.amount_cents >= 0 ? "amt-pos" : "amt-neg"}>

                      {formatCents(Math.abs(t.amount_cents))}

                      {t.amount_cents < 0 ? " (debit)" : ""}

                    </span>

                  </TD>

                  <TD title={t.counterparty_name}>{t.counterparty_name || "—"}</TD>

                  <TD subtle title={t.reference}>{t.reference || "—"}</TD>

                  <TD>

                    {t.order_id ? (

                      <a href={`/bo/orders?open=${t.order_id}`} className="link-mono">

                        #{t.order_id}

                      </a>

                    ) : (

                      <span className="cell-sub">—</span>

                    )}

                  </TD>

                  <TD>

                    {t.purchase_id ? (

                      <a href={`/bo/finance/purchases/${t.purchase_id}`} className="link-mono">

                        #{t.purchase_id}

                      </a>

                    ) : (

                      <span className="cell-sub">—</span>

                    )}

                  </TD>

                </TR>

              ))}

            </TBody>

          </DataTable>



          {transactions.length === 0 && (

            <div style={{ padding: "32px 0", textAlign: "center", color: "var(--muted-2)", fontSize: 13 }}>

              No transactions. Import a CSV to get started.

            </div>

          )}



          {transactions.length > 0 && (

            <div className="pager">

              <div className="info">

                <b>{transactions.length}</b> transactions

                {unlinkedCount > 0 && (

                  <> · <b>{unlinkedCount}</b> not yet linked</>

                )}

              </div>

            </div>

          )}

        </>

      )}

    </div>

  );

}


