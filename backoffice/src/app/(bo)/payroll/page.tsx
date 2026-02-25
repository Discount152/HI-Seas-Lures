"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { DataTable, TBody, THead, TD, TH, TR } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import {
  getPayrollEmployees,
  createPayrollEmployee,
  getPayrollPayments,
  createPayrollPayment,
  type PayrollEmployeeItem,
  type PayrollPaymentItem,
} from "@/lib/metrics";
import { useCurrency } from "@/contexts/CurrencyContext";
import { usePermissions } from "@/hooks/usePermissions";

export default function PayrollPage() {
  const { formatCents } = useCurrency();
  const { can } = usePermissions();
  const canManage = can("bo.manage_payroll");
  const [employees, setEmployees] = useState<PayrollEmployeeItem[]>([]);
  const [payments, setPayments] = useState<PayrollPaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [employeeFilter, setEmployeeFilter] = useState<number | "">("");
  const [modalEmployee, setModalEmployee] = useState(false);
  const [modalPayment, setModalPayment] = useState(false);
  const [formEmployee, setFormEmployee] = useState({ name: "", identifier: "" });
  const [formPayment, setFormPayment] = useState({ employee_id: 0, payment_date: "", gross_amount_cents: "", note: "" });
  const [saving, setSaving] = useState(false);

  const fetchEmployees = useCallback(async () => {
    const { status, data } = await getPayrollEmployees();
    if (status === 200 && data) setEmployees(data.results);
    else setEmployees([]);
  }, []);

  const fetchPayments = useCallback(async () => {
    const { status, data } = await getPayrollPayments(
      employeeFilter !== "" ? { employee_id: employeeFilter } : undefined
    );
    if (status === 200 && data) setPayments(data.results);
    else setPayments([]);
  }, [employeeFilter]);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchEmployees(), fetchPayments()]).finally(() => setLoading(false));
  }, [fetchEmployees, fetchPayments]);

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formEmployee.name.trim()) return;
    setSaving(true);
    const { status } = await createPayrollEmployee({ name: formEmployee.name.trim(), identifier: formEmployee.identifier.trim() || undefined });
    setSaving(false);
    if (status === 201) {
      setModalEmployee(false);
      setFormEmployee({ name: "", identifier: "" });
      fetchEmployees();
    }
  };

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const gross = Math.round(parseFloat(formPayment.gross_amount_cents || "0") * 100);
    if (!formPayment.employee_id || !formPayment.payment_date) return;
    setSaving(true);
    const { status } = await createPayrollPayment({
      employee_id: formPayment.employee_id,
      payment_date: formPayment.payment_date,
      gross_amount_cents: gross,
      note: formPayment.note.trim() || undefined,
    });
    setSaving(false);
    if (status === 201) {
      setModalPayment(false);
      setFormPayment({ employee_id: 0, payment_date: "", gross_amount_cents: "", note: "" });
      fetchPayments();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payroll"
        subtitle="Record-keeping for employees and payments (no calculation)"
        right={
          canManage && (
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setModalEmployee(true)}>Add employee</Button>
              <Button onClick={() => setModalPayment(true)}>Add payment</Button>
            </div>
          )
        }
      />

      <Card>
        <CardHeader><CardTitle className="text-sm">Employees</CardTitle></CardHeader>
        <CardContent>
          {loading && <p className="text-sm text-gray-500">Loading…</p>}
          {!loading && (
            <DataTable>
              <THead><TH>Name</TH><TH>Identifier</TH></THead>
              <TBody>
                {employees.map((e) => (
                  <TR key={e.id}><TD className="font-medium">{e.name}</TD><TD>{e.identifier || "—"}</TD></TR>
                ))}
              </TBody>
            </DataTable>
          )}
          {!loading && employees.length === 0 && <p className="text-sm text-gray-500">No employees yet.</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">Payments</CardTitle>
            <select
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value === "" ? "" : parseInt(e.target.value, 10))}
              className="text-sm border border-gray-300 rounded px-2 py-1"
            >
              <option value="">All employees</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable>
            <THead><TH>Employee</TH><TH>Date</TH><TH align="right">Gross</TH><TH>Note</TH></THead>
            <TBody>
              {payments.map((p) => (
                <TR key={p.id}>
                  <TD className="font-medium">{p.employee_name}</TD>
                  <TD>{new Date(p.payment_date).toLocaleDateString()}</TD>
                  <TD align="right">{formatCents(p.gross_amount_cents)}</TD>
                  <TD>{p.note || "—"}</TD>
                </TR>
              ))}
            </TBody>
          </DataTable>
          {payments.length === 0 && !loading && <p className="text-sm text-gray-500">No payments.</p>}
        </CardContent>
      </Card>

      <Modal isOpen={modalEmployee} onClose={() => setModalEmployee(false)} title="Add employee">
        <form onSubmit={handleCreateEmployee} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Name *</label>
            <input type="text" value={formEmployee.name} onChange={(e) => setFormEmployee((f) => ({ ...f, name: e.target.value }))} className="w-full border rounded px-3 py-2" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Identifier</label>
            <input type="text" value={formEmployee.identifier} onChange={(e) => setFormEmployee((f) => ({ ...f, identifier: e.target.value }))} className="w-full border rounded px-3 py-2" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalEmployee(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={modalPayment} onClose={() => setModalPayment(false)} title="Add payment">
        <form onSubmit={handleCreatePayment} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Employee *</label>
            <select value={formPayment.employee_id} onChange={(e) => setFormPayment((f) => ({ ...f, employee_id: parseInt(e.target.value, 10) }))} className="w-full border rounded px-3 py-2" required>
              <option value={0}>Select</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Payment date *</label>
            <input type="date" value={formPayment.payment_date} onChange={(e) => setFormPayment((f) => ({ ...f, payment_date: e.target.value }))} className="w-full border rounded px-3 py-2" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Gross amount (€)</label>
            <input type="number" step="0.01" min="0" value={formPayment.gross_amount_cents} onChange={(e) => setFormPayment((f) => ({ ...f, gross_amount_cents: e.target.value }))} className="w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Note</label>
            <input type="text" value={formPayment.note} onChange={(e) => setFormPayment((f) => ({ ...f, note: e.target.value }))} className="w-full border rounded px-3 py-2" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalPayment(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
