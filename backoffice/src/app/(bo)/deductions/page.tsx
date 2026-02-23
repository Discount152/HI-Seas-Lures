"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { DataTable, TBody, THead, TD, TH, TR } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import {
  getTimeEntries,
  createTimeEntry,
  deleteTimeEntry,
  getTimeEntriesExportUrl,
  getMileageEntries,
  createMileageEntry,
  deleteMileageEntry,
  getMileageEntriesExportUrl,
  type TimeEntryItem,
  type MileageEntryItem,
} from "@/lib/metrics";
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

export default function DeductionsPage() {
  const { can } = usePermissions();
  const canManage = can("bo.manage_deductions");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [timeEntries, setTimeEntries] = useState<TimeEntryItem[]>([]);
  const [mileageEntries, setMileageEntries] = useState<MileageEntryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalTime, setModalTime] = useState(false);
  const [modalMileage, setModalMileage] = useState(false);
  const [formTime, setFormTime] = useState({ date: "", hours: "", description: "", category: "work_from_home" });
  const [formMileage, setFormMileage] = useState({ date: "", km: "", description: "", purpose: "business" });
  const [saving, setSaving] = useState(false);

  const fetchAll = useCallback(async () => {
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
    setLoading(true);
    fetchAll().finally(() => setLoading(false));
  }, [fetchAll]);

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
      fetchAll();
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
      fetchAll();
    }
  };

  const handleDeleteTime = async (id: number) => {
    if (!confirm("Delete this time entry?")) return;
    const { status } = await deleteTimeEntry(id);
    if (status === 204) fetchAll();
  };

  const handleDeleteMileage = async (id: number) => {
    if (!confirm("Delete this mileage entry?")) return;
    const { status } = await deleteMileageEntry(id);
    if (status === 204) fetchAll();
  };

  const exportParams = dateFrom || dateTo ? { date_from: dateFrom || undefined, date_to: dateTo || undefined } : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Deductions"
        subtitle="Time and mileage for tax deduction evidence (e.g. work-from-home, business travel)"
        right={
          canManage && (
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
          {loading && <div className="p-4 text-sm text-gray-500">Loading…</div>}
          {!loading && (
            <DataTable>
              <THead>
                <TH>Date</TH>
                <TH>Hours</TH>
                <TH>Category</TH>
                <TH>Description</TH>
                {canManage && <TH />}
              </THead>
              <TBody>
                {timeEntries.map((e) => (
                  <TR key={e.id}>
                    <TD>{new Date(e.date).toLocaleDateString()}</TD>
                    <TD>{e.hours}</TD>
                    <TD>{TIME_CATEGORIES[e.category] ?? e.category}</TD>
                    <TD>{e.description || "—"}</TD>
                    {canManage && (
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
          {!loading && timeEntries.length === 0 && (
            <div className="p-4 text-sm text-gray-500">No time entries.</div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Mileage entries</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!loading && (
            <DataTable>
              <THead>
                <TH>Date</TH>
                <TH>Km</TH>
                <TH>Purpose</TH>
                <TH>Description</TH>
                {canManage && <TH />}
              </THead>
              <TBody>
                {mileageEntries.map((e) => (
                  <TR key={e.id}>
                    <TD>{new Date(e.date).toLocaleDateString()}</TD>
                    <TD>{e.km}</TD>
                    <TD>{MILEAGE_PURPOSES[e.purpose] ?? e.purpose}</TD>
                    <TD>{e.description || "—"}</TD>
                    {canManage && (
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
          {!loading && mileageEntries.length === 0 && (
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
    </div>
  );
}
