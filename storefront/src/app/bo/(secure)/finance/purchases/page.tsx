"use client";



import { useCallback, useEffect, useMemo, useState } from "react";

import Link from "next/link";

import { Plus, Search } from "lucide-react";

import { Button } from "@/bo/ui/Button";

import { TBody, THead, TD, TH, TR } from "@/bo/ui/Table";

import { Modal } from "@/bo/ui/Modal";

import {

  getPurchasesList,

  createPurchase,

  PURCHASE_CATEGORIES,

  type PurchaseListItem,

} from "@/bo/lib/metrics";

import { useCurrency } from "@/bo/contexts/CurrencyContext";

import { usePermissions } from "@/bo/hooks/usePermissions";

import { useFinanceHeaderActions } from "@/bo/finance-header-actions";



const defaultDateFrom = () => {

  const d = new Date();

  d.setDate(d.getDate() - 89);

  return d.toISOString().slice(0, 10);

};

const defaultDateTo = () => new Date().toISOString().slice(0, 10);



export default function FinancePurchasesPage() {

  const { formatCents } = useCurrency();

  const { can } = usePermissions();

  const canManage = can("bo.manage_purchases");

  const [filters, setFilters] = useState({

    date_from: defaultDateFrom(),

    date_to: defaultDateTo(),

    supplier: "",

    category: "",

  });

  const [page, setPage] = useState(1);

  const [data, setData] = useState<{ results: PurchaseListItem[]; count: number; num_pages: number } | null>(null);

  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);

  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({

    supplier_name: "",

    supplier_vat_id: "",

    invoice_number: "",

    invoice_date: "",

    description: "",

    amount_ex_vat_cents: "",

    vat_rate_percent: "21",

    category: "other",

  });



  const fetchList = useCallback(async () => {

    setLoading(true);

    const { status, data: res } = await getPurchasesList({

      date_from: filters.date_from || undefined,

      date_to: filters.date_to || undefined,

      supplier: filters.supplier || undefined,

      category: filters.category || undefined,

      page,

    });

    if (status === 200 && res) setData(res);

    else setData(null);

    setLoading(false);

  }, [filters.date_from, filters.date_to, filters.supplier, filters.category, page]);



  useEffect(() => {

    queueMicrotask(() => fetchList());

  }, [fetchList]);



  const headerActions = useMemo(

    () =>

      canManage ? (

        <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>

          <Plus strokeWidth={2.1} />

          Add purchase

        </Button>

      ) : null,

    [canManage]

  );



  useFinanceHeaderActions(headerActions);



  const handleCreate = async (e: React.FormEvent) => {

    e.preventDefault();

    const amountEx = Math.round(parseFloat(form.amount_ex_vat_cents || "0") * 100);

    if (!form.supplier_name.trim()) return;

    setSaving(true);

    const { status } = await createPurchase({

      supplier_name: form.supplier_name.trim(),

      supplier_vat_id: form.supplier_vat_id.trim() || undefined,

      invoice_number: form.invoice_number.trim() || undefined,

      invoice_date: form.invoice_date || undefined,

      description: form.description.trim() || undefined,

      amount_ex_vat_cents: amountEx,

      vat_rate_percent: parseInt(form.vat_rate_percent, 10) || 21,

      category: form.category,

    });

    setSaving(false);

    if (status === 201) {

      setModalOpen(false);

      setForm({ supplier_name: "", supplier_vat_id: "", invoice_number: "", invoice_date: "", description: "", amount_ex_vat_cents: "", vat_rate_percent: "21", category: "other" });

      fetchList();

    }

  };



  return (

    <div>

      <div className="toolbar">

        <div className="filters">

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

          <div className="field">

            <label>Supplier</label>

            <div className="with-icon">

              <Search strokeWidth={2} />

              <input

                type="text"

                placeholder="Search supplier"

                value={filters.supplier}

                onChange={(e) => setFilters((f) => ({ ...f, supplier: e.target.value }))}

              />

            </div>

          </div>

          <div className="field">

            <label>Category</label>

            <select

              value={filters.category}

              onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}

            >

              <option value="">All</option>

              {PURCHASE_CATEGORIES.map((c) => (

                <option key={c.value} value={c.value}>{c.label}</option>

              ))}

            </select>

          </div>

        </div>

      </div>



      {loading && (

        <div style={{ padding: "32px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>

          Loading…

        </div>

      )}



      {!loading && data && (
        <div className="table-card">
          <div className="table-head">
            <div className="t">Purchases <span>({data.count})</span></div>
          </div>
          <div className="table-scroll">
            <table className="data">
              <THead>
                <TH>Supplier</TH>
                <TH>Invoice #</TH>
                <TH>Date</TH>
                <TH>Category</TH>
                <TH align="right">Ex VAT</TH>
                <TH align="right">VAT</TH>
                <TH align="right">Incl VAT</TH>
              </THead>
              <TBody>
                {data.results.map((p) => (
                  <TR key={p.id}>
                    <TD>
                      <Link
                        href={`/bo/finance/purchases/${p.id}`}
                        className="link-mono"
                        style={{ fontFamily: "var(--font)", fontWeight: 600 }}
                      >
                        {p.supplier_name}
                      </Link>
                    </TD>
                    <TD className="cell-mono">{p.invoice_number || "—"}</TD>
                    <TD subtle>{p.invoice_date ? new Date(p.invoice_date).toLocaleDateString() : "—"}</TD>
                    <TD>{PURCHASE_CATEGORIES.find((c) => c.value === p.category)?.label ?? p.category}</TD>
                    <TD align="right">{formatCents(p.amount_ex_vat_cents)}</TD>
                    <TD align="right">{formatCents(p.vat_cents)}</TD>
                    <TD align="right" className="cell-strong">{formatCents(p.amount_incl_vat_cents)}</TD>
                  </TR>
                ))}
              </TBody>
            </table>
          </div>
          {data.results.length === 0 && (
            <div style={{ padding: "32px 16px", textAlign: "center", color: "var(--muted-2)", fontSize: 13 }}>
              No purchases in this period.
            </div>
          )}
          {data.num_pages > 1 && (
            <div className="pager">
              <div className="info">
                Page <b>{page}</b> of <b>{data.num_pages}</b> · <b>{data.count}</b> purchases
              </div>
              <div className="btns">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  style={page <= 1 ? { opacity: 0.5 } : undefined}
                >
                  Previous
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={page >= data.num_pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}



      <Modal

        isOpen={modalOpen}

        onClose={() => setModalOpen(false)}

        title="Add purchase"

        footer={

          <>

            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>

              Cancel

            </Button>

            <Button type="submit" form="purchase-form" variant="primary" disabled={saving}>

              {saving ? "Saving…" : "Save"}

            </Button>

          </>

        }

      >

        <form id="purchase-form" onSubmit={handleCreate}>

          <div className="dfield">

            <label>Supplier name *</label>

            <input

              type="text"

              placeholder="e.g. Pacific Tackle Components"

              value={form.supplier_name}

              onChange={(e) => setForm((f) => ({ ...f, supplier_name: e.target.value }))}

              required

            />

          </div>

          <div className="dfield">

            <label>Supplier VAT ID</label>

            <input

              type="text"

              placeholder="Optional"

              value={form.supplier_vat_id}

              onChange={(e) => setForm((f) => ({ ...f, supplier_vat_id: e.target.value }))}

            />

          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>

            <div className="dfield">

              <label>Invoice number</label>

              <input

                type="text"

                value={form.invoice_number}

                onChange={(e) => setForm((f) => ({ ...f, invoice_number: e.target.value }))}

              />

            </div>

            <div className="dfield">

              <label>Invoice date</label>

              <input

                type="date"

                value={form.invoice_date}

                onChange={(e) => setForm((f) => ({ ...f, invoice_date: e.target.value }))}

              />

            </div>

          </div>

          <div className="dfield">

            <label>Description</label>

            <textarea

              placeholder="Optional"

              value={form.description}

              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}

              rows={2}

            />

          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>

            <div className="dfield">

              <label>Amount ex VAT (USD)</label>

              <input

                type="number"

                step="0.01"

                min="0"

                placeholder="0.00"

                value={form.amount_ex_vat_cents}

                onChange={(e) => setForm((f) => ({ ...f, amount_ex_vat_cents: e.target.value }))}

              />

            </div>

            <div className="dfield">

              <label>VAT rate</label>

              <select

                value={form.vat_rate_percent}

                onChange={(e) => setForm((f) => ({ ...f, vat_rate_percent: e.target.value }))}

              >

                <option value="0">0%</option>

                <option value="9">9%</option>

                <option value="21">21%</option>

              </select>

            </div>

          </div>

          <div className="dfield">

            <label>Category</label>

            <select

              value={form.category}

              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}

            >

              {PURCHASE_CATEGORIES.map((c) => (

                <option key={c.value} value={c.value}>{c.label}</option>

              ))}

            </select>

          </div>

        </form>

      </Modal>

    </div>

  );

}


