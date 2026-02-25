"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { DataTable, TBody, THead, TD, TH, TR } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import {
  getPurchasesList,
  createPurchase,
  PURCHASE_CATEGORIES,
  type PurchaseListItem,
} from "@/lib/metrics";
import { useCurrency } from "@/contexts/CurrencyContext";
import { usePermissions } from "@/hooks/usePermissions";

const defaultDateFrom = () => {
  const d = new Date();
  d.setDate(d.getDate() - 89);
  return d.toISOString().slice(0, 10);
};
const defaultDateTo = () => new Date().toISOString().slice(0, 10);

export default function PurchasesPage() {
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
    <div className="space-y-6">
      <PageHeader
        title="Purchases"
        subtitle="Expenses and receipts for VAT deduction"
        right={
          canManage && (
            <Button onClick={() => setModalOpen(true)}>
              Add purchase
            </Button>
          )
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Filters</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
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
          <div>
            <label className="block text-xs text-gray-500 mb-1">Supplier</label>
            <input
              type="text"
              placeholder="Search supplier"
              value={filters.supplier}
              onChange={(e) => setFilters((f) => ({ ...f, supplier: e.target.value }))}
              className="border border-gray-300 rounded px-2 py-1.5 text-sm w-48"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Category</label>
            <select
              value={filters.category}
              onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
              className="border border-gray-300 rounded px-2 py-1.5 text-sm"
            >
              <option value="">All</option>
              {PURCHASE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading && <div className="p-8 text-center text-gray-500">Loading…</div>}
          {!loading && data && (
            <>
              <DataTable>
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
                      <TD className="font-medium">
                        <Link href={`/purchases/${p.id}`} className="text-indigo-600 hover:text-indigo-800">
                          {p.supplier_name}
                        </Link>
                      </TD>
                      <TD>{p.invoice_number || "—"}</TD>
                      <TD>{p.invoice_date ? new Date(p.invoice_date).toLocaleDateString() : "—"}</TD>
                      <TD>{PURCHASE_CATEGORIES.find((c) => c.value === p.category)?.label ?? p.category}</TD>
                      <TD align="right">{formatCents(p.amount_ex_vat_cents)}</TD>
                      <TD align="right">{formatCents(p.vat_cents)}</TD>
                      <TD align="right" className="font-medium">{formatCents(p.amount_incl_vat_cents)}</TD>
                    </TR>
                  ))}
                </TBody>
              </DataTable>
              {data.results.length === 0 && (
                <div className="p-8 text-center text-gray-500">No purchases in this period.</div>
              )}
              {data.num_pages > 1 && (
                <div className="px-4 py-3 border-t border-gray-200 flex justify-between">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-gray-600">Page {page} of {data.num_pages}</span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= data.num_pages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add purchase">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Supplier name *</label>
            <input
              type="text"
              value={form.supplier_name}
              onChange={(e) => setForm((f) => ({ ...f, supplier_name: e.target.value }))}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Supplier VAT ID</label>
            <input
              type="text"
              value={form.supplier_vat_id}
              onChange={(e) => setForm((f) => ({ ...f, supplier_vat_id: e.target.value }))}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Invoice number</label>
              <input
                type="text"
                value={form.invoice_number}
                onChange={(e) => setForm((f) => ({ ...f, invoice_number: e.target.value }))}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Invoice date</label>
              <input
                type="date"
                value={form.invoice_date}
                onChange={(e) => setForm((f) => ({ ...f, invoice_date: e.target.value }))}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm min-h-[60px]"
              rows={2}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount ex VAT (€)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.amount_ex_vat_cents}
                onChange={(e) => setForm((f) => ({ ...f, amount_ex_vat_cents: e.target.value }))}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">VAT rate %</label>
              <select
                value={form.vat_rate_percent}
                onChange={(e) => setForm((f) => ({ ...f, vat_rate_percent: e.target.value }))}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
              >
                <option value="0">0%</option>
                <option value="9">9%</option>
                <option value="21">21%</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
            >
              {PURCHASE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
