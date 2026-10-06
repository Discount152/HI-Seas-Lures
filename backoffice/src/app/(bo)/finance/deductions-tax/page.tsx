"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { DataTable, TBody, THead, TD, TH, TR } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import {
  getFinanceVatSummary,
  getFinanceVatExportUrl,
  getTaxCalendar,
  getTimeEntries,
  createTimeEntry,
  deleteTimeEntry,
  getTimeEntriesExportUrl,
  getMileageEntries,
  createMileageEntry,
  deleteMileageEntry,
  getMileageEntriesExportUrl,
  type FinanceVatSummaryResponse,
  type TaxDeadlineItem,
  type TimeEntryItem,
  type MileageEntryItem,
} from "@/lib/metrics";
import { useCurrency } from "@/contexts/CurrencyContext";
import { usePermissions } from "@/hooks/usePermissions";

const TIME_CATEGORIES: Record<string, string> = {
  work_from_home: "Work from home",
  travel: "Travel",
  other: "Other",
};
const MILEAGE_PURPOSES: Record<string, string> = {
  business: "Business",
  client_visit: "Client visit",
  other: "Other",
};

/** Combined Deductions & Tax — VAT report, tax calendar, time and mileage for tax deduction evidence. */
export default function FinanceDeductionsTaxPage() {
  const { formatCents } = useCurrency();
  const { can } = usePermissions();
  const canManageDeductions = can("bo.manage_deductions");
  const [vatData, setVatData] = useState<FinanceVatSummaryResponse | null>(null);
  const [deadlines, setDeadlines] = useState<TaxDeadlineItem[]>([]);
  const [vatLoading, setVatLoading] = useState(true);
  const [vatError, setVatError] = useState(false);
  const [range, setRange] = useState("30d");

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [timeEntries, setTimeEntries] = useState<TimeEntryItem[]>([]);
  const [mileageEntries, setMileageEntries] = useState<MileageEntryItem[]>([]);
  const [deductionsLoading, setDeductionsLoading] = useState(true);
  const [modalTime, setModalTime] = useState(false);
  const [modalMileage, setModalMileage] = useState(false);
  const [formTime, setFormTime] = useState({ date: "", hours: "", description: "", category: "work_from_home" });
  const [formMileage, setFormMileage] = useState({ date: "", km: "", description: "", purpose: "business" });
  const [saving, setSaving] = useState(false);

  const fetchVat = useCallback(async () => {
    setVatLoading(true);
    setVatError(false);
    const [vatRes, calRes] = await Promise.all([
      getFinanceVatSummary({ range }),
      getTaxCalendar({ days_ahead: 90 }),
    ]);
    if (vatRes.status === 200 && vatRes.data) setVatData(vatRes.data);
    else setVatError(true);
    if (calRes.status === 200 && calRes.data) setDeadlines(calRes.data.results);
    else setDeadlines([]);
    setVatLoading(false);
  }, [range]);

  const fetchDeductions = useCallback(async () => {
    const params = dateFrom || dateTo ? { date_from: dateFrom || undefined, date_to: dateTo || undefined } : undefined;
    const [timeRes, mileageRes] = await Promise.all([
      getTimeEntries(params),
      getMileageEntries(params),
    ]);
    if (timeRes.status === 200 && timeRes.data) setTimeEntries(timeRes.data.results);
    else setTimeEntries([]);
    if (mileageRes.status === 200 && mileageRes.data) setMileageEntries(mileageRes.data.results);
    else setMileageEntries([]);
  }, [dateFrom, dateTo]);

  useEffect(() => {
    queueMicrotask(() => fetchVat());
  }, [fetchVat]);

  useEffect(() => {
    setDeductionsLoading(true);
    fetchDeductions().finally(() => setDeductionsLoading(false));
  }, [fetchDeductions]);

  const handleCreateTime = async (e: React.FormEvent) => {
    e.preventDefault();
    const hours = parseFloat(formTime.hours);
    if (!formTime.date || Number.isNaN(hours)) return;
    setSaving(true);
    const { status } = await createTimeEntry({
      date: formTime.date,
      hours,
      description: formTime.description.trim() || undefined,
      category: formTime.category,
    });
    setSaving(false);
    if (status === 201) {
      setModalTime(false);
      setFormTime({ date: "", hours: "", description: "", category: "work_from_home" });
      fetchDeductions();
    }
  };

  const handleCreateMileage = async (e: React.FormEvent) => {
    e.preventDefault();
    const km = parseFloat(formMileage.km);
    if (!formMileage.date || Number.isNaN(km)) return;
    setSaving(true);
    const { status } = await createMileageEntry({
      date: formMileage.date,
      km,
      description: formMileage.description.trim() || undefined,
      purpose: formMileage.purpose,
    });
    setSaving(false);
    if (status === 201) {
      setModalMileage(false);
      setFormMileage({ date: "", km: "", description: "", purpose: "business" });
      fetchDeductions();
    }
  };

  const handleDeleteTime = async (id: number) => {
    if (!confirm("Delete this time entry?")) return;
    const { status } = await deleteTimeEntry(id);
    if (status === 204) fetchDeductions();
  };

  const handleDeleteMileage = async (id: number) => {
    if (!confirm("Delete this mileage entry?")) return;
    const { status } = await deleteMileageEntry(id);
    if (status === 204) fetchDeductions();
  };

  const exportUrl = getFinanceVatExportUrl({ range });
  const exportParams = dateFrom || dateTo ? { date_from: dateFrom || undefined, date_to: dateTo || undefined } : undefined;

  return (
    <div className="space-y-8">
      {/* Tax / VAT section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">VAT & Tax</h2>
          <div className="flex items-center gap-2">
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="text-sm border border-gray-300 rounded px-2 py-1.5 bg-white"
            >
              <option value="7d">7 days</option>
              <option value="14d">14 days</option>
              <option value="30d">30 days</option>
              <option value="90d">90 days</option>
            </select>
            <Button variant="secondary" size="sm" onClick={fetchVat}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
            <Button variant="secondary" size="sm" asChild>
              <a href={exportUrl} download target="_blank" rel="noopener noreferrer">
                <Download className="h-4 w-4 mr-1" />
                Export for VAT return
              </a>
            </Button>
          </div>
        </div>

        {vatData && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                VAT summary — {vatData.period.start} to {vatData.period.end}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {vatData.by_rate.map((r) => (
                  <div key={r.rate} className="rounded-lg border border-gray-200 p-3">
                    <div className="text-xs font-medium text-gray-500">VAT {r.rate}%</div>
                    <div className="text-lg font-semibold text-gray-900">{formatCents(r.turnover_cents)} turnover</div>
                    <div className="text-sm text-gray-600">{formatCents(r.vat_cents)} VAT</div>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-gray-200 space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-gray-700">Total turnover</span>
                  <span className="font-semibold">{formatCents(vatData.total_turnover_cents)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="font-medium text-gray-700">VAT collected (sales)</span>
                  <span className="font-semibold">{formatCents(vatData.total_vat_cents)}</span>
                </div>
                {"deductible_vat_cents" in vatData && (
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-gray-700">VAT deductible (purchases)</span>
                    <span className="font-semibold">−{formatCents(vatData.deductible_vat_cents)}</span>
                  </div>
                )}
                {"net_vat_cents" in vatData && (
                  <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                    <span className="font-medium text-gray-900">Net VAT</span>
                    <span className="font-bold">{formatCents(vatData.net_vat_cents)}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {vatLoading && (
          <Card>
            <CardContent className="py-12">
              <div className="text-center text-gray-500">Loading…</div>
            </CardContent>
          </Card>
        )}
        {vatError && (
          <Card>
            <CardContent className="py-12">
              <div className="text-center text-red-600">Failed to load VAT summary</div>
            </CardContent>
          </Card>
        )}

        <Card className="mt-4">
          <CardHeader>
            <CardTitle className="text-sm">Tax calendar (next 90 days)</CardTitle>
          </CardHeader>
          <CardContent>
            {deadlines.length === 0 ? (
              <p className="text-sm text-gray-500">
                No upcoming deadlines configured. Add deadlines in the database (bo_tax_deadline) or via admin to see them here.
              </p>
            ) : (
              <ul className="space-y-2">
                {deadlines.map((d) => (
                  <li key={d.id} className="flex justify-between items-center text-sm">
                    <span className="font-medium">{d.label}</span>
                    <span className="text-gray-600">
                      Due {new Date(d.due_date).toLocaleDateString()}
                      {d.reminder_days > 0 && ` (remind ${d.reminder_days} days before)`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Deductions section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Deductions (time & mileage)</h2>
          {canManageDeductions && (
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setModalTime(true)}>Log time</Button>
              <Button variant="secondary" onClick={() => setModalMileage(true)}>Log mileage</Button>
              <a
                href={getTimeEntriesExportUrl(exportParams)}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center"
              >
                <Button variant="secondary">Export time (CSV)</Button>
              </a>
              <a
                href={getMileageEntriesExportUrl(exportParams)}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center"
              >
                <Button variant="secondary">Export mileage (CSV)</Button>
              </a>
            </div>
          )}
        </div>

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
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Time entries</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {deductionsLoading && <div className="p-4 text-sm text-gray-500">Loading…</div>}
            {!deductionsLoading && (
              <DataTable>
                <THead>
                  <TH>Date</TH>
                  <TH>Hours</TH>
                  <TH>Category</TH>
                  <TH>Description</TH>
                  {canManageDeductions && <TH />}
                </THead>
                <TBody>
                  {timeEntries.map((e) => (
                    <TR key={e.id}>
                      <TD>{new Date(e.date).toLocaleDateString()}</TD>
                      <TD>{e.hours}</TD>
                      <TD>{TIME_CATEGORIES[e.category] ?? e.category}</TD>
                      <TD>{e.description || "—"}</TD>
                      {canManageDeductions && (
                        <TD>
                          <button
                            type="button"
                            onClick={() => handleDeleteTime(e.id)}
                            className="text-red-600 text-sm hover:underline"
                          >
                            Delete
                          </button>
                        </TD>
                      )}
                    </TR>
                  ))}
                </TBody>
              </DataTable>
            )}
            {!deductionsLoading && timeEntries.length === 0 && (
              <div className="p-4 text-sm text-gray-500">No time entries.</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Mileage entries</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {!deductionsLoading && (
              <DataTable>
                <THead>
                  <TH>Date</TH>
                  <TH>Km</TH>
                  <TH>Purpose</TH>
                  <TH>Description</TH>
                  {canManageDeductions && <TH />}
                </THead>
                <TBody>
                  {mileageEntries.map((e) => (
                    <TR key={e.id}>
                      <TD>{new Date(e.date).toLocaleDateString()}</TD>
                      <TD>{e.km}</TD>
                      <TD>{MILEAGE_PURPOSES[e.purpose] ?? e.purpose}</TD>
                      <TD>{e.description || "—"}</TD>
                      {canManageDeductions && (
                        <TD>
                          <button
                            type="button"
                            onClick={() => handleDeleteMileage(e.id)}
                            className="text-red-600 text-sm hover:underline"
                          >
                            Delete
                          </button>
                        </TD>
                      )}
                    </TR>
                  ))}
                </TBody>
              </DataTable>
            )}
            {!deductionsLoading && mileageEntries.length === 0 && (
              <div className="p-4 text-sm text-gray-500">No mileage entries.</div>
            )}
          </CardContent>
        </Card>

        {modalTime && (
          <Modal isOpen={modalTime} title="Log time" onClose={() => setModalTime(false)}>
            <form onSubmit={handleCreateTime} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={formTime.date}
                  onChange={(e) => setFormTime((f) => ({ ...f, date: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-1.5 w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Hours</label>
                <input
                  type="number"
                  step="0.25"
                  min="0"
                  required
                  value={formTime.hours}
                  onChange={(e) => setFormTime((f) => ({ ...f, hours: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-1.5 w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={formTime.category}
                  onChange={(e) => setFormTime((f) => ({ ...f, category: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-1.5 w-full"
                >
                  {Object.entries(TIME_CATEGORIES).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description (optional)</label>
                <input
                  type="text"
                  value={formTime.description}
                  onChange={(e) => setFormTime((f) => ({ ...f, description: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-1.5 w-full"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={() => setModalTime(false)}>Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
              </div>
            </form>
          </Modal>
        )}

        {modalMileage && (
          <Modal isOpen={modalMileage} title="Log mileage" onClose={() => setModalMileage(false)}>
            <form onSubmit={handleCreateMileage} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={formMileage.date}
                  onChange={(e) => setFormMileage((f) => ({ ...f, date: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-1.5 w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Km</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  required
                  value={formMileage.km}
                  onChange={(e) => setFormMileage((f) => ({ ...f, km: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-1.5 w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Purpose</label>
                <select
                  value={formMileage.purpose}
                  onChange={(e) => setFormMileage((f) => ({ ...f, purpose: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-1.5 w-full"
                >
                  {Object.entries(MILEAGE_PURPOSES).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description (optional, e.g. from/to)</label>
                <input
                  type="text"
                  value={formMileage.description}
                  onChange={(e) => setFormMileage((f) => ({ ...f, description: e.target.value }))}
                  className="border border-gray-300 rounded px-2 py-1.5 w-full"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={() => setModalMileage(false)}>Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
              </div>
            </form>
          </Modal>
        )}
      </section>
    </div>
  );
}
