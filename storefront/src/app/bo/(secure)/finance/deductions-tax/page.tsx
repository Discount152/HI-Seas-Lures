"use client";



import { useCallback, useEffect, useState } from "react";

import { Download, RefreshCw } from "lucide-react";

import { Card, CardHeader, CardTitle } from "@/bo/ui/Card";

import { Button } from "@/bo/ui/Button";

import { TBody, THead, TD, TH, TR } from "@/bo/ui/Table";

import { Modal } from "@/bo/ui/Modal";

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

} from "@/bo/lib/metrics";

import { useCurrency } from "@/bo/contexts/CurrencyContext";

import { usePermissions } from "@/bo/hooks/usePermissions";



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



const RANGE_OPTIONS = [

  { value: "7d", label: "7d" },

  { value: "14d", label: "14d" },

  { value: "30d", label: "30d" },

  { value: "90d", label: "90d" },

] as const;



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

    <div>

      <section className="sec">

        <div className="sec-head">

          <h2>VAT & Tax</h2>

          <div className="head-actions">

            <div className="seg" role="group" aria-label="Date range">

              {RANGE_OPTIONS.map((opt) => (

                <button

                  key={opt.value}

                  type="button"

                  className={range === opt.value ? "on" : undefined}

                  onClick={() => setRange(opt.value)}

                >

                  {opt.label}

                </button>

              ))}

            </div>

            <Button variant="ghost" size="sm" onClick={fetchVat}>
              <RefreshCw strokeWidth={1.9} />
              Refresh
            </Button>

            <a

              href={exportUrl}

              download

              target="_blank"

              rel="noopener noreferrer"

              className="btn btn-ghost btn-sm"

            >

              <Download strokeWidth={1.9} />

              Export for VAT return

            </a>

          </div>

        </div>



        {vatData && (

          <Card style={{ marginBottom: 16 }}>

            <CardHeader>

              <div>

                <CardTitle>VAT summary</CardTitle>

                <div className="card-sub">

                  {vatData.period.start} – {vatData.period.end}

                </div>

              </div>

            </CardHeader>

            <div className="vatgrid">

              {vatData.by_rate.map((r) => (

                <div key={r.rate} className="vatcell">

                  <div className="r">VAT {r.rate}%</div>

                  <div className="t">{formatCents(r.turnover_cents)}</div>

                  <div className="x">{formatCents(r.vat_cents)} VAT</div>

                </div>

              ))}

            </div>

            <div className="vat-summary">

              <div className="row">

                <span className="k">Total turnover</span>

                <span className="v">{formatCents(vatData.total_turnover_cents)}</span>

              </div>

              <div className="row">

                <span className="k">VAT collected (sales)</span>

                <span className="v">{formatCents(vatData.total_vat_cents)}</span>

              </div>

              {"deductible_vat_cents" in vatData && (

                <div className="row">

                  <span className="k">VAT deductible (purchases)</span>

                  <span className="v">−{formatCents(vatData.deductible_vat_cents)}</span>

                </div>

              )}

              {"net_vat_cents" in vatData && (

                <div className="row net">

                  <span className="k">Net VAT</span>

                  <span className="v">{formatCents(vatData.net_vat_cents)}</span>

                </div>

              )}

            </div>

          </Card>

        )}



        {vatLoading && (

          <Card style={{ marginBottom: 16 }}>

            <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>

              Loading…

            </div>

          </Card>

        )}

        {vatError && (

          <Card style={{ marginBottom: 16 }}>

            <div style={{ padding: "32px 0", textAlign: "center" }}>

              <p className="msg-err">Failed to load VAT summary</p>

            </div>

          </Card>

        )}



        <Card>

          <CardHeader>

            <div>

              <CardTitle>Tax calendar</CardTitle>

              <div className="card-sub">Next 90 days</div>

            </div>

          </CardHeader>

          {deadlines.length === 0 ? (

            <p className="sec-note">

              No upcoming deadlines configured. Add deadlines in the database (bo_tax_deadline) or via admin to see them here.

            </p>

          ) : (

            <div className="rank">

              {deadlines.map((d) => (

                <div key={d.id} className="rank-row">

                  <div className="rank-name">{d.label}</div>

                  <div className="rank-val" style={{ fontWeight: 500, color: "var(--muted)" }}>

                    Due {new Date(d.due_date).toLocaleDateString()}

                    {d.reminder_days > 0 && ` (remind ${d.reminder_days} days before)`}

                  </div>

                </div>

              ))}

            </div>

          )}

        </Card>

      </section>



      <section className="sec">

        <div className="sec-head">

          <h2>Deductions (time & mileage)</h2>

          {canManageDeductions && (

            <div className="head-actions">

              <Button variant="ghost" size="sm" onClick={() => setModalTime(true)}>

                Log time

              </Button>

              <Button variant="ghost" size="sm" onClick={() => setModalMileage(true)}>

                Log mileage

              </Button>

              <a

                href={getTimeEntriesExportUrl(exportParams)}

                download

                target="_blank"

                rel="noopener noreferrer"

                className="btn btn-ghost btn-sm"

              >

                Export time (CSV)

              </a>

              <a

                href={getMileageEntriesExportUrl(exportParams)}

                download

                target="_blank"

                rel="noopener noreferrer"

                className="btn btn-ghost btn-sm"

              >

                Export mileage (CSV)

              </a>

            </div>

          )}

        </div>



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

          </div>

        </div>



        <div className="table-card" style={{ marginBottom: 16 }}>

          <div className="table-head">

            <div className="t">Time entries <span>({timeEntries.length})</span></div>

          </div>

          <div className="table-scroll">

            <table className="data">

              <THead>

                <TH>Date</TH>

                <TH>Hours</TH>

                <TH>Category</TH>

                <TH>Description</TH>

                {canManageDeductions && <TH />}

              </THead>

              <TBody>

                {!deductionsLoading &&
                  timeEntries.map((e) => (

                    <TR key={e.id}>

                      <TD subtle>{new Date(e.date).toLocaleDateString()}</TD>

                      <TD numeric>{e.hours}</TD>

                      <TD>{TIME_CATEGORIES[e.category] ?? e.category}</TD>

                      <TD subtle>{e.description || "—"}</TD>

                      {canManageDeductions && (

                        <TD>

                          <button type="button" className="rowdel" onClick={() => handleDeleteTime(e.id)}>

                            Delete

                          </button>

                        </TD>

                      )}

                    </TR>

                  ))}

              </TBody>

            </table>

          </div>

          {deductionsLoading && (
            <div style={{ padding: "24px 16px", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>
              Loading…
            </div>
          )}
          {!deductionsLoading && timeEntries.length === 0 && (

            <div style={{ padding: "24px 16px", textAlign: "center", color: "var(--muted-2)", fontSize: 13 }}>

              No time entries.

            </div>

          )}

        </div>



        <div className="table-card">

          <div className="table-head">

            <div className="t">Mileage entries <span>({mileageEntries.length})</span></div>

          </div>

          <div className="table-scroll">

            <table className="data">

              <THead>

                <TH>Date</TH>

                <TH>Km</TH>

                <TH>Purpose</TH>

                <TH>Description</TH>

                {canManageDeductions && <TH />}

              </THead>

              <TBody>

                {!deductionsLoading &&

                  mileageEntries.map((e) => (

                    <TR key={e.id}>

                      <TD subtle>{new Date(e.date).toLocaleDateString()}</TD>

                      <TD numeric>{e.km}</TD>

                      <TD>{MILEAGE_PURPOSES[e.purpose] ?? e.purpose}</TD>

                      <TD subtle>{e.description || "—"}</TD>

                      {canManageDeductions && (

                        <TD>

                          <button type="button" className="rowdel" onClick={() => handleDeleteMileage(e.id)}>

                            Delete

                          </button>

                        </TD>

                      )}

                    </TR>

                  ))}

              </TBody>

            </table>

          </div>

          {!deductionsLoading && mileageEntries.length === 0 && (

            <div style={{ padding: "24px 16px", textAlign: "center", color: "var(--muted-2)", fontSize: 13 }}>

              No mileage entries.

            </div>

          )}

        </div>



        <Modal

          isOpen={modalTime}

          onClose={() => setModalTime(false)}

          title="Log time"

          footer={

            <>

              <Button type="button" variant="ghost" onClick={() => setModalTime(false)}>Cancel</Button>

              <Button type="submit" form="time-form" variant="primary" disabled={saving}>

                {saving ? "Saving…" : "Save"}

              </Button>

            </>

          }

        >

          <form id="time-form" onSubmit={handleCreateTime}>

            <div className="dfield">

              <label>Date *</label>

              <input

                type="date"

                required

                value={formTime.date}

                onChange={(e) => setFormTime((f) => ({ ...f, date: e.target.value }))}

              />

            </div>

            <div className="dfield">

              <label>Hours *</label>

              <input

                type="number"

                step="0.25"

                min="0"

                placeholder="0.0"

                required

                value={formTime.hours}

                onChange={(e) => setFormTime((f) => ({ ...f, hours: e.target.value }))}

              />

            </div>

            <div className="dfield">

              <label>Category</label>

              <select

                value={formTime.category}

                onChange={(e) => setFormTime((f) => ({ ...f, category: e.target.value }))}

              >

                {Object.entries(TIME_CATEGORIES).map(([v, l]) => (

                  <option key={v} value={v}>{l}</option>

                ))}

              </select>

            </div>

            <div className="dfield">

              <label>Description</label>

              <input

                type="text"

                placeholder="Optional"

                value={formTime.description}

                onChange={(e) => setFormTime((f) => ({ ...f, description: e.target.value }))}

              />

            </div>

          </form>

        </Modal>



        <Modal

          isOpen={modalMileage}

          onClose={() => setModalMileage(false)}

          title="Log mileage"

          footer={

            <>

              <Button type="button" variant="ghost" onClick={() => setModalMileage(false)}>Cancel</Button>

              <Button type="submit" form="mileage-form" variant="primary" disabled={saving}>

                {saving ? "Saving…" : "Save"}

              </Button>

            </>

          }

        >

          <form id="mileage-form" onSubmit={handleCreateMileage}>

            <div className="dfield">

              <label>Date *</label>

              <input

                type="date"

                required

                value={formMileage.date}

                onChange={(e) => setFormMileage((f) => ({ ...f, date: e.target.value }))}

              />

            </div>

            <div className="dfield">

              <label>Km *</label>

              <input

                type="number"

                step="0.1"

                min="0"

                placeholder="0.0"

                required

                value={formMileage.km}

                onChange={(e) => setFormMileage((f) => ({ ...f, km: e.target.value }))}

              />

            </div>

            <div className="dfield">

              <label>Purpose</label>

              <select

                value={formMileage.purpose}

                onChange={(e) => setFormMileage((f) => ({ ...f, purpose: e.target.value }))}

              >

                {Object.entries(MILEAGE_PURPOSES).map(([v, l]) => (

                  <option key={v} value={v}>{l}</option>

                ))}

              </select>

            </div>

            <div className="dfield">

              <label>Description</label>

              <input

                type="text"

                placeholder="Optional, e.g. from/to"

                value={formMileage.description}

                onChange={(e) => setFormMileage((f) => ({ ...f, description: e.target.value }))}

              />

            </div>

          </form>

        </Modal>

      </section>

    </div>

  );

}


